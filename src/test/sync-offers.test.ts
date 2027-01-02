import { describe, expect, it } from "vitest";
import { createSyncHandler, type SyncDb } from "../../supabase/functions/sync-offers/handler";
import { parseDetails, sign } from "../../supabase/functions/sync-offers/adapters/aliexpress";
import { classifyStatus, isSafeHttpsUrl, patchFor } from "../../supabase/functions/sync-offers/logic";
import type { StoreAdapter } from "../../supabase/functions/sync-offers/adapters/types";

const row = (o: Record<string, unknown>) => ({ id: "o1", product_id: "p1", store: "aliexpress", external_product_id: "100000000001", affiliate_url: "https://s.click.aliexpress.com/e/_x", price: 5, in_stock: true, price_source: "manual", ...o });

function setup(rows: ReturnType<typeof row>[], adapter: Partial<StoreAdapter> = {}, env: Record<string, string> = { K: "1", SYNC_CRON_SECRET: "sek" }) {
  const patches: Record<string, unknown>[] = [];
  const prices: unknown[][] = [];
  const db: SyncDb = {
    apiStores: async () => ["aliexpress"],
    offers: async () => rows,
    patchOffer: async (id, patch) => { patches.push({ id, ...patch }); },
    syncProductPrice: async (...a) => { prices.push(a); },
  };
  const ad: StoreAdapter = { store: "aliexpress", batchSize: 2, requiredSecrets: ["K"], fetchLive: async (items) => new Map(items.map((i) => [i.externalId, i.externalId.endsWith("1") ? { price: 9, originalPrice: 12, inStock: true } : "missing"])), ...adapter };
  const handler = createSyncHandler({ env: (n) => env[n], isAdmin: async () => false, db: () => db, adapters: { aliexpress: ad }, now: () => new Date("2026-12-20T00:00:00Z"), fetchImpl: (async (u: string) => new Response("", { status: String(u).includes("gone") ? 404 : 200 })) as unknown as typeof fetch });
  const call = (body: unknown, headers: Record<string, string> = { "x-cron-secret": "sek" }) => handler(new Request("https://x/f", { method: "POST", headers, body: JSON.stringify(body) }));
  return { call, patches, prices };
}

describe("sync-offers", () => {
  it("rejects callers without admin or cron secret", async () => {
    const { call } = setup([row({})]);
    expect((await call({}, {})).status).toBe(401);
    expect((await call({}, { "x-cron-secret": "bad" })).status).toBe(401);
  });
  it("updates live offers and flags missing ones as unavailable", async () => {
    const { call, patches, prices } = setup([row({}), row({ id: "o2", external_product_id: "100000000002" })]);
    const res = await (await call({})).json();
    expect(res.updated).toBe(2);
    expect(patches[0]).toMatchObject({ id: "o1", price: 9, price_source: "api_sync", in_stock: true, link_status: "ok" });
    expect(patches[1]).toMatchObject({ id: "o2", in_stock: false, link_status: "broken" });
    expect(prices).toEqual([["p1", "aliexpress", 9, 12]]);
  });
  it("skips store when secrets are missing and offers without external id", async () => {
    const { call, patches } = setup([row({}), row({ id: "o3", external_product_id: null })], {}, { SYNC_CRON_SECRET: "sek" });
    const res = await (await call({})).json();
    expect(res.updated).toBe(0);
    expect(res.skipped).toBe(2);
    expect(res.stores.aliexpress.reason).toBe("MISSING_SECRETS");
    expect(patches).toHaveLength(0);
  });
  it("provider failure marks sync_error without touching price", async () => {
    const { call, patches } = setup([row({})], { fetchLive: async () => { throw new Error("boom"); } });
    const res = await (await call({})).json();
    expect(res.failed).toBe(1);
    expect(patches[0]).toEqual({ id: "o1", sync_error: "PROVIDER_ERROR" });
  });
  it("link check flags 404 only, blocks private hosts", async () => {
    const { call, patches } = setup([row({ affiliate_url: "https://shop.com/gone" }), row({ id: "o2", affiliate_url: "https://shop.com/ok" }), row({ id: "o3", affiliate_url: "https://127.0.0.1/x" })]);
    const res = await (await call({ mode: "links" })).json();
    expect(res).toMatchObject({ ok: 1, broken: 2 });
    expect(patches.map((p) => p["link_status"])).toEqual(["broken", "ok", "broken"]);
  });
});

describe("helpers", () => {
  it("classifies statuses", () => {
    expect([404, 410, 200, 302, 403, 429, 500].map(classifyStatus)).toEqual(["broken", "broken", "ok", "ok", "unknown", "unknown", "unknown"]);
  });
  it("url safety", () => {
    expect(isSafeHttpsUrl("https://amazon.com/x")).toBe(true);
    for (const u of ["http://a.com", "https://localhost/x", "https://10.0.0.1/", "https://a.b@c.com/", "https://[::1]/", "nope"]) expect(isSafeHttpsUrl(u)).toBe(false);
  });
  it("patchFor missing keeps price", () => {
    expect(patchFor("missing", "t")).not.toHaveProperty("price");
  });
  it("parses aliexpress details and drops priceless products", () => {
    const json = { aliexpress_affiliate_productdetail_get_response: { resp_result: { result: { products: { product: [{ product_id: 100000000001, target_sale_price: "9.5", target_original_price: "12" }, { product_id: 100000000002, target_sale_price: "0" }] } } } } };
    const m = parseDetails(json);
    expect(m.get("100000000001")).toEqual({ price: 9.5, originalPrice: 12, inStock: true });
    expect(m.has("100000000002")).toBe(false);
  });
  it("signs deterministically", async () => {
    expect(await sign({ b: "2", a: "1" }, "s")).toBe(await sign({ a: "1", b: "2" }, "s"));
  });
});

import { decideProductState, runScanBatch, type ScanDb, type ScanOfferRow } from "../../supabase/functions/sync-offers/scan";
import { parseEbayItem } from "../../supabase/functions/sync-offers/adapters/ebay";
import { shipDays } from "../../supabase/functions/sync-offers/adapters/aliexpress";

describe("decideProductState", () => {
  it("unpublishes when no live offer, republishes only auto-hidden products", () => {
    expect(decideProductState([{ in_stock: false, link_status: "ok" }], { is_active: true, extra_details: null })).toEqual({ action: "unpublish", reason: "out_of_stock" });
    expect(decideProductState([{ in_stock: false, link_status: "broken" }], { is_active: true, extra_details: null })).toEqual({ action: "unpublish", reason: "dead_link" });
    expect(decideProductState([{ in_stock: false, link_status: "broken" }, { in_stock: true, link_status: "ok" }], { is_active: true, extra_details: null })).toEqual({ action: "none" });
    expect(decideProductState([{ in_stock: true, link_status: "ok" }], { is_active: false, extra_details: { scan_unpublished: true } })).toEqual({ action: "republish" });
    expect(decideProductState([{ in_stock: true, link_status: "ok" }], { is_active: false, extra_details: null })).toEqual({ action: "none" });
  });
});

describe("runScanBatch", () => {
  const offer = (o: Partial<ScanOfferRow>): ScanOfferRow => ({ id: "o1", product_id: "p1", store: "aliexpress", external_product_id: "100000000001", affiliate_url: "https://s.click.aliexpress.com/e/_x", price: 10, currency: "ILS", in_stock: true, price_source: "api_sync", link_status: "ok", ...o });
  function make(rows: ScanOfferRow[], products: { id: string; title: string; source: string; is_active: boolean; extra_details: Record<string, unknown> | null }[]) {
    const offers = new Map(rows.map((r) => [r.id, { ...r }]));
    const productUpdates: Record<string, Record<string, unknown>> = {};
    let run: unknown = null;
    const db: ScanDb = {
      createRun: async () => ({ id: "11111111-1111-1111-1111-111111111111", startedAt: "2026-12-20T00:00:00Z" }),
      pending: async () => ({ rows, remaining: rows.length }),
      patchOffer: async (id, patch) => { Object.assign(offers.get(id)!, patch); },
      offerStates: async (ids) => [...offers.values()].filter((o) => ids.includes(o.product_id)).map((o) => ({ product_id: o.product_id, in_stock: o.in_stock, link_status: o.link_status })),
      products: async () => products,
      updateProduct: async (id, patch) => { productUpdates[id] = patch; },
      bumpRun: async (_id, counts, flagged, finished) => { run = { counts, flagged, finished }; },
    };
    return { db, productUpdates, offers, getRun: () => run };
  }
  const adapter = (res: (id: string) => unknown): StoreAdapter => ({ store: "aliexpress", batchSize: 20, requiredSecrets: [], fetchLive: async (items) => new Map(items.map((i) => [i.externalId, res(i.externalId) as never])) });
  const deps = (db: ScanDb, ad: StoreAdapter, fetchImpl?: typeof fetch) => ({ db, adapters: { aliexpress: ad }, apiStores: new Set(["aliexpress"]), env: () => undefined, fetchImpl: fetchImpl ?? ((async () => new Response("", { status: 200 })) as unknown as typeof fetch), now: () => new Date("2026-12-20T01:00:00Z") });

  it("updates price, counts changes, and unpublishes dead products", async () => {
    const m = make(
      [offer({}), offer({ id: "o2", product_id: "p2", external_product_id: "100000000002" }), offer({ id: "o3", product_id: "p3", external_product_id: "100000000003" })],
      [{ id: "p1", title: "A", source: "aliexpress", is_active: true, extra_details: null }, { id: "p2", title: "B", source: "aliexpress", is_active: true, extra_details: null }, { id: "p3", title: "C", source: "aliexpress", is_active: true, extra_details: { keep: 1 } }],
    );
    const res = await runScanBatch(deps(m.db, adapter((id) => id.endsWith("1") ? { price: 12, originalPrice: null, inStock: true } : id.endsWith("2") ? "missing" : { price: 10, originalPrice: null, inStock: false })), { limit: 30 });
    expect(res).toMatchObject({ scanned: 3, priceUpdated: 1, deadLinks: 1, outOfStock: 1, unpublished: 2, done: true, remaining: 0 });
    expect(m.productUpdates["p1"]).toMatchObject({ price: 12 });
    expect(m.productUpdates["p1"]!["is_active"]).toBeUndefined();
    expect(m.productUpdates["p2"]).toMatchObject({ is_active: false, extra_details: { scan_unpublished: true, scan_reason: "dead_link" } });
    expect(m.productUpdates["p3"]).toMatchObject({ is_active: false, extra_details: { keep: 1, scan_unpublished: true, scan_reason: "out_of_stock" } });
    expect(res.flagged.map((f) => f.reason).sort()).toEqual(["dead_link", "out_of_stock"]);
  });
  it("republishes an auto-hidden product that is back", async () => {
    const m = make([offer({ in_stock: false })], [{ id: "p1", title: "A", source: "aliexpress", is_active: false, extra_details: { scan_unpublished: true, scan_reason: "out_of_stock", k: 1 } }]);
    const res = await runScanBatch(deps(m.db, adapter(() => ({ price: 10, originalPrice: null, inStock: true }))), { limit: 30 });
    expect(res.republished).toBe(1);
    expect(m.productUpdates["p1"]).toMatchObject({ is_active: true, extra_details: { k: 1 } });
  });
  it("does not overwrite the product price with a non-ILS eBay price, and ignores provider errors for state", async () => {
    const m = make([offer({ store: "ebay", product_id: "p1", currency: "USD" })], [{ id: "p1", title: "A", source: "ebay", is_active: true, extra_details: null }]);
    const d = { ...deps(m.db, adapter(() => ({ price: 20, originalPrice: null, inStock: true, currency: "USD" }))), adapters: { ebay: adapter(() => ({ price: 20, originalPrice: null, inStock: true, currency: "USD" })) }, apiStores: new Set(["ebay"]) };
    await runScanBatch(d, { limit: 30 });
    expect(m.productUpdates["p1"]!["price"]).toBeUndefined();
    const m2 = make([offer({})], [{ id: "p1", title: "A", source: "aliexpress", is_active: true, extra_details: null }]);
    const res = await runScanBatch(deps(m2.db, { ...adapter(() => null), fetchLive: async () => { throw new Error("x"); } }), { limit: 30 });
    expect(res).toMatchObject({ errors: 1, unpublished: 0 });
  });
  it("falls back to link check for stores without an API and only flags proven 404", async () => {
    const m = make([offer({ id: "o1", store: "shein", product_id: "p1", affiliate_url: "https://shop.com/gone" }), offer({ id: "o2", store: "shein", product_id: "p2", affiliate_url: "https://shop.com/blocked" })],
      [{ id: "p1", title: "A", source: "shein", is_active: true, extra_details: null }, { id: "p2", title: "B", source: "shein", is_active: true, extra_details: null }]);
    const f = (async (u: string) => new Response("", { status: String(u).includes("gone") ? 404 : 403 })) as unknown as typeof fetch;
    const res = await runScanBatch(deps(m.db, adapter(() => null), f), { limit: 30 });
    expect(res).toMatchObject({ deadLinks: 1, skipped: 2, unpublished: 1 });
    expect(m.offers.get("o2")!.link_status).toBe("ok");
  });
});

describe("store live parsers", () => {
  it("parses eBay getItem: availability, currency, shipping days, ILS-only shipping cost", () => {
    const now = Date.parse("2026-12-20T00:00:00Z");
    const r = parseEbayItem({ price: { value: "19.99", currency: "USD" }, estimatedAvailabilities: [{ estimatedAvailabilityStatus: "OUT_OF_STOCK" }], shippingOptions: [{ shippingCost: { value: "5", currency: "USD" }, minEstimatedDeliveryDate: "2026-12-27T00:00:00Z", maxEstimatedDeliveryDate: "2027-01-03T00:00:00Z" }] }, now);
    expect(r).toMatchObject({ price: 19.99, currency: "USD", inStock: false, shipping: { cost: null, daysMin: 7, daysMax: 14 } });
    expect(parseEbayItem({ price: { value: "10", currency: "ILS" }, shippingOptions: [{ shippingCost: { value: "0", currency: "ILS" } }] }, now)).toMatchObject({ inStock: true, shipping: { cost: 0 } });
    expect(parseEbayItem({}, now)).toBe("missing");
    expect(parseEbayItem({ price: { value: "1", currency: "USD" }, itemEndDate: "2026-01-01T00:00:00Z" }, now)).toBe("missing");
  });
  it("parses AliExpress ship_to_days only when sane", () => {
    expect(shipDays("7-12")).toEqual({ min: 7, max: 12 });
    expect(shipDays(9)).toEqual({ min: null, max: 9 });
    expect(shipDays("soon")).toBeNull();
    expect(shipDays(400)).toBeNull();
  });
});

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

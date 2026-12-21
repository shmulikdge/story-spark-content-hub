import { describe, expect, it } from "vitest";
import { createSearchHandler, corsHeaders } from "../../supabase/functions/search-all-stores/handler";
import { parseImpact } from "../../supabase/functions/_shared/adapters/impact";
import { parseEbay } from "../../supabase/functions/_shared/adapters/ebay";
import { parseQuery, parseLinks } from "../../supabase/functions/_shared/adapters/aliexpress";
import { finalize, type NormalizedProduct, type StoreSearchAdapter } from "../../supabase/functions/_shared/adapters/types";

const item = (o: Partial<NormalizedProduct> = {}): NormalizedProduct => ({ store: "x", external_product_id: "1", title: "Dog stroller", image_url: "https://i.com/a.jpg", price: 10, currency: "USD", original_price: null, commission_rate: null, in_stock: true, affiliate_url: "https://t.com/a", ean_upc_sku: null, ...o });
const adapter = (store: string, over: Partial<StoreSearchAdapter> = {}): StoreSearchAdapter => ({ store, requiredSecrets: ["K"], search: async () => [item({ store })], ...over });

function make(adapters: Record<string, StoreSearchAdapter>, env: Record<string, string> = { K: "1" }, admin = true) {
  const h = createSearchHandler({ env: (n) => env[n], isAdmin: async () => admin, adapters, timeoutMs: 50 });
  return (body: unknown, headers: Record<string, string> = { authorization: "Bearer t", origin: "https://www.ourpetpath.com" }, method = "POST") =>
    h(new Request("https://x/f", { method, headers, body: method === "POST" ? JSON.stringify(body) : undefined }));
}

describe("search-all-stores", () => {
  it("answers preflight with CORS for the site and no body", async () => {
    const r = await make({})({}, { origin: "https://www.ourpetpath.com" }, "OPTIONS");
    expect(r.status).toBe(204);
    expect(r.headers.get("access-control-allow-origin")).toBe("https://www.ourpetpath.com");
    expect(corsHeaders("https://evil.com")["Access-Control-Allow-Origin"]).toBe("https://www.ourpetpath.com");
  });
  it("requires admin", async () => {
    expect((await make({ a: adapter("a") }, { K: "1" }, false)({ query: "dog" })).status).toBe(401);
  });
  it("skips stores without secrets and keeps going", async () => {
    const r = await make({ a: adapter("a"), b: adapter("b", { requiredSecrets: ["MISSING"] }) })({ query: "dog stroller" });
    const j = await r.json();
    expect(j.statuses.a).toEqual({ status: "ok", count: 1 });
    expect(j.statuses.b).toEqual({ status: "not_configured", count: 0 });
    expect(j.results).toHaveLength(1);
  });
  it("isolates failures and timeouts", async () => {
    const r = await make({
      a: adapter("a"),
      b: adapter("b", { search: async () => { throw new Error("boom secret=abc"); } }),
      c: adapter("c", { search: (_q, ctx) => new Promise((_, rej) => ctx.signal.addEventListener("abort", () => rej(new Error("aborted")))) }),
    })({ query: "dog" });
    const j = await r.json();
    expect(j.statuses.b.status).toBe("error");
    expect(j.statuses.c.status).toBe("timeout");
    expect(JSON.stringify(j)).not.toContain("secret=abc");
    expect(j.results).toHaveLength(1);
  });
  it("filters requested stores and validates the query", async () => {
    const call = make({ a: adapter("a"), b: adapter("b") });
    const j = await (await call({ query: "dog", stores: ["b", "nope"] })).json();
    expect(Object.keys(j.statuses).sort()).toEqual(["b", "nope"]);
    expect(j.statuses.nope.status).toBe("error");
    expect((await call({ query: "x" })).status).toBe(400);
  });
});

describe("normalizers", () => {
  it("finalize drops results without affiliate link and non-https images", () => {
    const out = finalize([item({ affiliate_url: "http://t.com" }), item({ image_url: "http://i.com/a.jpg", external_product_id: "2" }), item({ original_price: 5, external_product_id: "3" })]);
    expect(out.map((p) => p.external_product_id)).toEqual(["2", "3"]);
    expect(out[0]!.image_url).toBe("");
    expect(out[1]!.original_price).toBeNull();
  });
  it("parses impact items", () => {
    const r = parseImpact({ Items: [{ CatalogItemId: "77", Name: "Dog Stroller", ImageUrl: "https://i.com/x.jpg", CurrentPrice: "99.9", OriginalPrice: "120", Currency: "usd", Url: "https://imp.i1/xyz", Gtin: "0123456789012", StockAvailability: "InStock" }, { Name: "no id" }] });
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ store: "impact", price: 99.9, original_price: 120, currency: "USD", ean_upc_sku: "0123456789012", in_stock: true });
  });
  it("parses ebay, requires affiliate url", () => {
    const r = parseEbay({ itemSummaries: [{ itemId: "v1|1|0", title: "Stroller", image: { imageUrl: "https://i.ebayimg.com/a.jpg" }, price: { value: "45.00", currency: "USD" }, itemAffiliateWebUrl: "https://www.ebay.com/itm/1?campid=5338" }, { itemId: "2", title: "plain", itemWebUrl: "https://www.ebay.com/itm/2" }] });
    expect(r).toHaveLength(1);
    expect(r[0]!.price).toBe(45);
  });
  it("parses aliexpress query and links", () => {
    const q = parseQuery({ aliexpress_affiliate_product_query_response: { resp_result: { result: { products: { product: [{ product_id: 1005001234567, product_title: "Leash", target_sale_price: "3.5", target_original_price: "7", commission_rate: "7.0%", product_detail_url: "https://www.aliexpress.com/item/1005001234567.html" }] } } } } });
    expect(q[0]).toMatchObject({ id: "1005001234567", price: 3.5, commission: 7 });
    const l = parseLinks({ aliexpress_affiliate_link_generate_response: { resp_result: { result: { promotion_links: { promotion_link: [{ source_value: "https://www.aliexpress.com/item/1005001234567.html", promotion_link: "https://s.click.aliexpress.com/e/_x" }] } } } } });
    expect(l.get("1005001234567")).toBe("https://s.click.aliexpress.com/e/_x");
  });
});

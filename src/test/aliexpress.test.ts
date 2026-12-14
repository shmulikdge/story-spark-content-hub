import { createHmac } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { AliExpressError, callAliExpress, extractProductId, parseInput, parseProductQuery, ratingFromPercent, resolveProductId, signRequest } from "../../supabase/functions/fetch-aliexpress-product/aliexpress";
import { createHandler } from "../../supabase/functions/fetch-aliexpress-product/handler";

const id = "1005001234567890";
const row = { product_id: id, product_title: "Dog bed", target_sale_price: "ILS 25.50", target_original_price: "40", evaluate_rate: "94.5%", product_main_image_url: "https://ae01.alicdn.com/test.jpg" };
const wrapped = (method: string, result: unknown) => ({ [`aliexpress_affiliate_${method}_response`]: { resp_result: { resp_code: 200, result } } });
const env = (name: string) => ({ ALIEXPRESS_APP_KEY: "fixture-key", ALIEXPRESS_APP_SECRET: "fixture-secret", ALIEXPRESS_TRACKING_ID: "fixture-tracking" }[name]);
const request = (body: unknown, authorization?: string) => new Request("https://example.test/", { method: "POST", headers: authorization ? { authorization } : {}, body: JSON.stringify(body) });

describe("AliExpress security and parsing", () => {
  it("signs sorted non-empty parameters with HMAC-SHA256 excluding sign", async () => {
    const expected = createHmac("sha256", "fixture-secret").update("a1b2").digest("hex").toUpperCase();
    expect(await signRequest({ b: "2", sign: "ignored", a: "1", empty: "" }, "fixture-secret")).toBe(expected);
  });
  it("accepts only HTTPS AliExpress product URLs or numeric IDs", () => {
    expect(extractProductId(`https://www.aliexpress.com/item/${id}.html`)).toBe(id);
    expect(extractProductId(id)).toBe(id);
    expect(extractProductId(`https://evil.test/item/${id}.html`)).toBeNull();
    expect(extractProductId(`http://www.aliexpress.com/item/${id}.html`)).toBeNull();
  });
  it("never follows an off-domain short-link redirect", async () => {
    const fetchImpl = vi.fn(async () => new Response(null, { status: 302, headers: { location: `https://evil.test/item/${id}.html` } }));
    await expect(resolveProductId("https://a.aliexpress.com/_test", fetchImpl)).rejects.toThrow();
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
  it("validates bounded AI analysis batches and cursor input", () => {
    expect(parseInput({ action: "analyze_attributes", category: "beds", limit: 3 })).toEqual({ action: "analyze_attributes", category: "beds", limit: 3, after: null });
    expect(() => parseInput({ action: "analyze_attributes", limit: 5 })).toThrow();
    expect(() => parseInput({ action: "analyze_attributes", after: "not-a-uuid" })).toThrow();
  });
  it("validates query length and bounded integer pagination", () => {
    expect(parseInput({ action: "query", keywords: "dog bed" })).toEqual({ action: "query", keywords: "dog bed", page: 1, lang: "EN" });
    for (const page of [0, 21, 1.5]) expect(() => parseInput({ action: "query", keywords: "dog bed", page })).toThrow();
    expect(() => parseInput({ action: "query", keywords: "x" })).toThrow();
  });
  it("normalizes query prices and ratings without exposing provider fields", () => {
    const result = parseProductQuery(wrapped("product_query", { products: { product: [row] }, total_record_count: 30 }));
    expect(result.products[0]).toMatchObject({ price: 25.5, originalPrice: 40, rating: 4.7 });
    expect(result.total).toBe(30);
    expect(ratingFromPercent(101)).toBeNull();
    expect(ratingFromPercent(-1)).toBeNull();
  });
  it("does not expose provider error messages", async () => {
    const fetchImpl = async () => Response.json({ error_response: { code: "InvalidSignature", msg: "private request data" } });
    await expect(callAliExpress({ appKey: "fixture-key", appSecret: "fixture-secret" }, "test", {}, fetchImpl)).rejects.toEqual(new AliExpressError("PROVIDER_AUTH"));
  });
});

describe("AliExpress handler access rules", () => {
  it("rejects imports without sign-in before using provider credentials", async () => {
    const fetchImpl = vi.fn();
    const handler = createHandler({ env, isAdmin: async () => false, fetchImpl });
    expect((await handler(request({ input: id }))).status).toBe(401);
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it("rejects imports by non-admin signed-in callers", async () => {
    const handler = createHandler({ env, isAdmin: async () => false });
    expect((await handler(request({ input: id }, "Bearer fixture-token"))).status).toBe(403);
  });
  it("keeps AI image analysis admin-only and does not require AliExpress credentials", async () => {
    const analyzeImage = vi.fn();
    const denied = createHandler({ env: () => undefined, isAdmin: async () => false, analyzeImage });
    expect((await denied(request({ action: "analyze_attributes" }, "Bearer fixture-token"))).status).toBe(403);
    expect(analyzeImage).not.toHaveBeenCalled();
  });
  it("supports an optional tracking secret using the server configured default", async () => {
    const fetchImpl = vi.fn(async (_url: unknown, init?: RequestInit) => {
      expect(new URLSearchParams(String(init?.body)).has("tracking_id")).toBe(true);
      return Response.json(wrapped("product_query", { products: { product: [] }, total_record_count: 0 }));
    });
    const handler = createHandler({ env: name => name === "ALIEXPRESS_TRACKING_ID" ? undefined : env(name), isAdmin: async () => true, fetchImpl });
    const res = await handler(request({ action: "query", keywords: "dog bed" }));
    expect(res.status).toBe(200);
    expect((await res.json()).products).toEqual([]);
  });
  it("allows public search, generates official links, and caches bounded DTOs", async () => {
    const fetchImpl = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const params = new URLSearchParams(String(init?.body));
      const method = params.get("method");
      if (method === "aliexpress.affiliate.product.query") return Response.json(wrapped("product_query", { products: { product: [row] }, total_record_count: 30 }));
      return Response.json(wrapped("link_generate", { promotion_links: { promotion_link: [{ source_value: `https://www.aliexpress.com/item/${id}.html`, promotion_link: "https://s.click.aliexpress.com/e/_fixture" }] } }));
    });
    const handler = createHandler({ env, isAdmin: async () => false, fetchImpl });
    const body = { action: "query", keywords: "dog bed" };
    const res = await handler(request(body));
    expect(res.status).toBe(200);
    const result = await res.json();
    expect(result.products[0].affiliateLink).toBe("https://s.click.aliexpress.com/e/_fixture");
    expect(result.products[0]).not.toHaveProperty("detailUrl");
    expect(result.hasMore).toBe(true);
    expect((await handler(request(body))).status).toBe(200);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });
  it("allows public detail and verified admin import with official affiliate links", async () => {
    const fetchImpl = vi.fn(async (_url: unknown, init?: RequestInit) => {
      const method = new URLSearchParams(String(init?.body)).get("method");
      return Response.json(method === "aliexpress.affiliate.productdetail.get"
        ? wrapped("productdetail_get", { products: { product: [row] } })
        : wrapped("link_generate", { promotion_links: { promotion_link: [{ promotion_link: "https://s.click.aliexpress.com/e/_fixture" }] } }));
    });
    const handler = createHandler({ env, isAdmin: async () => true, fetchImpl });
    for (const body of [{ action: "detail", input: id }, { input: id }]) {
      const res = await handler(request(body, "Bearer fixture-token"));
      expect(res.status).toBe(200);
      expect((await res.json()).product.affiliateLink).toBe("https://s.click.aliexpress.com/e/_fixture");
    }
  });
});

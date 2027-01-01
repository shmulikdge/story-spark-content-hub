import { describe, expect, it } from "vitest";
import { buildEnrichPrompt, callGemini, capWords, parseEnrichment } from "@/lib/enrich";
import { parseArticle, slugifyEn } from "@/lib/articleGen";
import { parseEbay } from "../../supabase/functions/_shared/adapters/ebay";
import { cleanShipping } from "../../supabase/functions/_shared/adapters/types";
import { createEnrichHandler } from "../../supabase/functions/enrich-product/handler";

const tax = [{ slug: "travel", subs: ["carriers", "gps"] }, { slug: "accessories", subs: ["accessories"] }];

describe("enrichment validation", () => {
  it("caps title at 8 words, keeps technical terms, clamps category to the allowed list", () => {
    const e = parseEnrichment(JSON.stringify({
      title_he: "מכשיר מעקב GPS 4G לכלבים עמיד במים עם סוללה ארוכה במיוחד מאוד",
      category_slug: "made-up", sub_category_slug: "x", suggested_category: "מעקב",
      specs: [{ label: "סוללה", value: "7 ימים" }, { label: "", value: "x" }],
      pros: ["א", "ב", "ג", "ד", "ה"], cons: [], faq: [{ q: "מתאים לחתולים?", a: "לא צוין" }],
      facets: { species: ["dog", "unicorn"], features: ["GPS", "4g", "bad feature!"], size: "huge" },
    }), tax, "raw");
    expect(e.title_he.split(" ").length).toBeLessThanOrEqual(8);
    expect(e.title_he).toContain("GPS");
    expect(e.category_slug).toBe("accessories");
    expect(e.suggested_category).toBe("מעקב");
    expect(e.facets.species).toEqual(["dog"]);
    expect(e.facets.features).toEqual(["gps", "4g"]);
    expect(e.facets.size).toBeNull();
    expect(e.specs).toHaveLength(1);
    expect(e.pros).toHaveLength(4);
  });
  it("rejects non-JSON and empty titles", () => {
    expect(() => parseEnrichment("nope", tax, "r")).toThrow("INVALID_AI_RESPONSE");
    expect(() => parseEnrichment(JSON.stringify({ title_he: "" }), tax, "r")).toThrow("INVALID_AI_RESPONSE");
  });
  it("prompt forbids invention and lists taxonomy", () => {
    const p = buildEnrichPrompt({ title: "Dog GPS 4G" }, tax);
    expect(p).toContain("Never invent");
    expect(p).toContain("travel: carriers, gps");
    expect(capWords("a b c d e f g h i j")).toBe("a b c d e f g h");
  });
  it("callGemini sends key in header and maps rate limit", async () => {
    let seen: Headers | undefined;
    const ok = await callGemini("p", {}, { apiKey: "K", fetchImpl: (async (_u: unknown, init?: RequestInit) => { seen = new Headers(init?.headers); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "{}" }] } }] })); }) as typeof fetch });
    expect(ok).toBe("{}");
    expect(seen?.get("x-goog-api-key")).toBe("K");
    await expect(callGemini("p", {}, { apiKey: "K", fetchImpl: (async () => new Response("", { status: 429 })) as typeof fetch })).rejects.toThrow("AI_RATE_LIMITED");
  });
});

describe("article generator parsing", () => {
  it("normalizes slug, trims meta to 160 and strips H1", () => {
    const a = parseArticle(JSON.stringify({ title_he: "כותרת", title_en: "Best Harness 2026", slug: "Best Harness!!", meta_description: "ם".repeat(300), excerpt_he: "x", excerpt_en: "y", tags: "a,b,c,d,e,f,g", content_markdown: "# H1\n\n## חלק\n\n" + "טקסט ".repeat(30) }));
    expect(a.slug).toBe("best-harness");
    expect(a.meta_description.length).toBe(160);
    expect(a.tags.split(",").length).toBe(6);
    expect(a.content_markdown.startsWith("## חלק")).toBe(true);
    expect(slugifyEn("שלום")).toBe("");
    expect(() => parseArticle("{}")).toThrow();
  });
});

describe("shipping data is never guessed", () => {
  it("ebay: no shippingOptions => no shipping fields; ILS cost kept, USD cost dropped, days from dates", () => {
    const base = { itemId: "1", title: "t t t", price: { value: "10", currency: "USD" }, image: { imageUrl: "https://i/x.jpg" }, itemAffiliateWebUrl: "https://ebay.com/x" };
    const now = Date.parse("2026-12-01T00:00:00Z");
    const none = parseEbay({ itemSummaries: [base] }, now)[0]!;
    expect(none.shipping_cost).toBeNull();
    expect(none.shipping_days_min).toBeNull();
    const withOpt = parseEbay({ itemSummaries: [{ ...base, shippingOptions: [{ shippingCost: { value: "0.00", currency: "USD" }, minEstimatedDeliveryDate: "2026-12-08T00:00:00Z", maxEstimatedDeliveryDate: "2026-12-15T00:00:00Z" }] }] }, now)[0]!;
    expect(withOpt.shipping_cost).toBeNull(); // USD, לא ממירים ולא מסמנים "חינם"
    expect([withOpt.shipping_days_min, withOpt.shipping_days_max]).toEqual([7, 14]);
    const ils = parseEbay({ itemSummaries: [{ ...base, shippingOptions: [{ shippingCost: { value: "0", currency: "ILS" } }] }] }, now)[0]!;
    expect(ils.shipping_cost).toBe(0);
  });
  it("cleanShipping drops invalid and inverted ranges", () => {
    expect(cleanShipping({ shipping_cost: -1, shipping_days_min: 9, shipping_days_max: 3 })).toMatchObject({ shipping_cost: null, shipping_days_min: null, shipping_days_max: null });
  });
});

describe("admin AI handlers", () => {
  const deps = (admin: boolean) => ({ env: (n: string) => (n === "GEMINI_API_KEY" ? "k" : undefined), isAdmin: async () => admin });
  const req = (body: unknown) => new Request("https://x/f", { method: "POST", headers: { authorization: "Bearer abc.def.ghi-padding-padding", "content-type": "application/json", origin: "https://www.ourpetpath.com" }, body: JSON.stringify(body) });
  it("401 for non-admin, 400 for bad input, 503 without key", async () => {
    expect((await createEnrichHandler(deps(false))(req({ title: "abc" }))).status).toBe(401);
    expect((await createEnrichHandler(deps(true))(req({ title: "x" }))).status).toBe(400);
    expect((await createEnrichHandler({ ...deps(true), env: () => undefined })(req({ title: "abc" }))).status).toBe(503);
  });
});

import { extractGallery } from "../../supabase/functions/fetch-aliexpress-product/aliexpress";
describe("gallery + description", () => {
  it("extractGallery keeps https only, dedupes, caps at 12", () => {
    const g = extractGallery({ product_small_image_urls: { string: ["https://a/1.jpg", "http://bad/2.jpg", "https://a/1.jpg", "https://a/3.jpg"] } }, "https://a/main.jpg");
    expect(g).toEqual(["https://a/main.jpg", "https://a/1.jpg", "https://a/3.jpg"]);
    expect(extractGallery({}, "")).toEqual([]);
  });
  it("description_he is clipped", () => {
    const e = parseEnrichment(JSON.stringify({ title_he: "כותרת", category_slug: "travel", sub_category_slug: "gps", description_he: "א".repeat(2000), specs: [], pros: [], cons: [], faq: [], facets: {} }), [{ slug: "travel", subs: ["gps"] }], "r");
    expect(e.description_he.length).toBe(900);
  });
});

describe("callGemini 404 fallback", () => {
  it("lists models on 404 and retries with an available flash model", async () => {
    const calls: string[] = [];
    const f = (async (u: string) => {
      calls.push(String(u));
      if (String(u).includes("gemini-2.5-flash:generateContent")) return new Response(JSON.stringify({ error: { status: "NOT_FOUND" } }), { status: 404 });
      if (String(u).includes("/models?")) return new Response(JSON.stringify({ models: [{ name: "models/gemini-flash-latest", supportedGenerationMethods: ["generateContent"] }, { name: "models/embedding-001", supportedGenerationMethods: ["embedContent"] }] }));
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "{}" }] } }] }));
    }) as unknown as typeof fetch;
    expect(await callGemini("p", {}, { apiKey: "K", fetchImpl: f })).toBe("{}");
    expect(calls.some((c) => c.includes("gemini-flash-latest:generateContent"))).toBe(true);
  });
  it("still reports 404 with the model when nothing is available", async () => {
    const f = (async (u: string) => (String(u).includes("/models?") ? new Response("{}", { status: 403 }) : new Response("{}", { status: 404 }))) as unknown as typeof fetch;
    await expect(callGemini("p", {}, { apiKey: "K", model: "gemini-9", fetchImpl: f })).rejects.toThrow("AI_HTTP_404:gemini-9");
  });
});

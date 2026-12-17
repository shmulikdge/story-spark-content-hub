import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/data/taxonomy";
import { parseInput } from "../../supabase/functions/fetch-aliexpress-product/aliexpress";
import { createHandler } from "../../supabase/functions/fetch-aliexpress-product/handler";
import { passesQuality, PREMIUM_TOPICS, runPremiumImport, USD_TO_ILS, type Api, type Db } from "../../supabase/functions/fetch-aliexpress-product/maintenance";

const resp = (method: string, result: unknown) => ({ [`aliexpress_affiliate_${method}_response`]: { resp_result: { resp_code: 200, result } } });
const item = (id: string, price: string, extra: Record<string, unknown> = {}) => ({
  product_id: id, product_title: `Smart device ${id}`, target_sale_price: price, target_original_price: price, evaluate_rate: "96%",
  lastest_volume: 300, product_main_image_url: "https://ae01.alicdn.com/x.jpg", ...extra,
});

/** מסד נתונים מדומה: טבלה אחת בזיכרון עם select/upsert בסיסיים. */
function fakeDb(existing: Array<Record<string, unknown>> = []) {
  const rows = [...existing];
  const db: Db = {
    from: () => ({
      select: () => {
        const chain = { limit: () => ({ error: null }), order: () => chain, range: () => ({ data: rows, error: null }) };
        return chain;
      },
      upsert: (batch: Array<Record<string, unknown>>) => ({
        select: () => {
          const fresh = batch.filter((b) => !rows.some((r) => r["aliexpress_product_id"] === b["aliexpress_product_id"]));
          rows.push(...fresh);
          return { data: fresh.map((_, i) => ({ id: String(i) })), error: null };
        },
      }),
    }),
  };
  return { db, rows };
}

function fakeApi(items: Array<ReturnType<typeof item>>): Api {
  return {
    trackingId: "t",
    common: {},
    call: async (method, params) => {
      if (method.endsWith("product.query")) {
        return resp("product_query", { products: { product: params["page_no"] === "1" ? items : [] } });
      }
      return resp("link_generate", { promotion_links: { promotion_link: items.map((i) => ({ source_value: `https://www.aliexpress.com/item/${i.product_id}.html`, promotion_link: `https://s.click.aliexpress.com/e/${i.product_id}` })) } });
    },
  };
}

describe("premium topic plan", () => {
  it("maps every query to a real taxonomy category and subcategory for each of its pets", () => {
    for (const topic of PREMIUM_TOPICS) {
      for (const q of topic.queries) {
        const sub = CATEGORIES.find((c) => c.id === q.category)?.subcategories.find((s) => s.id === q.subcategory);
        expect(sub, `${q.keywords} -> ${q.category}/${q.subcategory}`).toBeDefined();
        for (const pet of topic.pets) expect(sub!.pets, `${q.keywords} for ${pet}`).toContain(pet);
      }
    }
  });
  it("matches the requested keywords", () => {
    const all = PREMIUM_TOPICS.flatMap((t) => t.queries.map((q) => q.keywords));
    for (const k of ["smart cat litter box", "smart pet feeder with camera", "pet stroller", "aquarium canister filter", "parrot stand", "wireless dog fence", "gps dog tracker collar"]) expect(all).toContain(k);
  });
});

describe("premium import rules", () => {
  it("applies the minimum price on top of rating and orders", () => {
    const p = { rating: 4.8, orders: 200, price: 100, imageUrl: "x" };
    expect(passesQuality(p)).toBe(true);
    expect(passesQuality(p, 40 * USD_TO_ILS)).toBe(false);
    expect(passesQuality({ ...p, price: 300 }, 40 * USD_TO_ILS)).toBe(true);
    expect(passesQuality({ ...p, rating: 4.0, price: 300 }, 40 * USD_TO_ILS)).toBe(false);
  });
  it("validates premium input and defaults to 40 USD", () => {
    expect(parseInput({ action: "import_premium", topics: ["gps", "gps"] })).toEqual({ action: "import_premium", topics: ["gps"], minPriceUsd: 40, from: 0 });
    expect(() => parseInput({ action: "import_premium", topics: [] })).toThrow();
    expect(() => parseInput({ action: "import_premium", topics: ["x;drop"] })).toThrow();
    expect(() => parseInput({ action: "import_premium", topics: ["gps"], minPriceUsd: -1 })).toThrow();
  });
  it("requires an admin session", async () => {
    const handler = createHandler({ env: () => "x", isAdmin: async () => false, db: () => ({ from: () => ({}) }) } as never);
    const noAuth = await handler(new Request("https://x.test/", { method: "POST", body: JSON.stringify({ action: "import_premium", topics: ["gps"] }) }));
    expect(noAuth.status).toBe(401);
    const notAdmin = await handler(new Request("https://x.test/", { method: "POST", headers: { authorization: "Bearer t" }, body: JSON.stringify({ action: "import_premium", topics: ["gps"] }) }));
    expect(notAdmin.status).toBe(403);
  });
  it("imports only items above the price floor, skips existing products and reports per topic", async () => {
    const { db, rows } = fakeDb([{ id: "e", aliexpress_product_id: "1005000000000003", title: "old", affiliate_link: "https://x/old" }]);
    const api = fakeApi([item("1005000000000001", "300"), item("1005000000000002", "50"), item("1005000000000003", "400"), item("1005000000000004", "500", { evaluate_rate: "80%" })]);
    const s = await runPremiumImport(db, api, ["gps"], { minPriceUsd: 40 });
    const gps = s.topics[0]!;
    expect(gps.imported).toBeGreaterThan(0);
    expect(rows.filter((r) => r["pet_types"]).every((r) => (r["price"] as number) >= 40 * USD_TO_ILS)).toBe(true);
    expect(rows.some((r) => r["aliexpress_product_id"] === "1005000000000002")).toBe(false); // מתחת למחיר המינימום
    expect(rows.some((r) => r["aliexpress_product_id"] === "1005000000000004")).toBe(false); // דירוג נמוך
    expect(rows.filter((r) => r["aliexpress_product_id"] === "1005000000000003")).toHaveLength(1); // לא הוכפל
    expect(gps.belowMinPrice).toBeGreaterThan(0);
    expect(gps.duplicates).toBeGreaterThan(0);
    expect(gps.lowQuality).toBeGreaterThan(0);
    expect(rows.find((r) => r["aliexpress_product_id"] === "1005000000000001")).toMatchObject({ category: "travel", subcategory: "walking", pet_types: ["dogs"] });
  });
});

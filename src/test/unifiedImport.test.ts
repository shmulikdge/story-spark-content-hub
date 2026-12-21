import { describe, expect, it } from "vitest";
import { matchResult, planMerge, resultToOffer, titleSimilarity, type StoreResult } from "@/lib/unifiedImport";
import type { Offer } from "@/lib/offers";
import type { Product } from "@/types/product";

const r = (o: Partial<StoreResult> = {}): StoreResult => ({ store: "ebay", external_product_id: "e1", title: "Foldable dog stroller for small pets", image_url: "", price: 40, currency: "USD", original_price: null, commission_rate: null, in_stock: true, affiliate_url: "https://ebay.com/itm/1?campid=1", ean_upc_sku: null, ...o });
const prod = (o: Partial<Product> = {}) => ({ id: "p1", title: "Foldable dog stroller for small pets", aliexpressProductId: null, affiliateLink: "https://s.click.aliexpress.com/e/_a", ...o }) as Product;
const none = new Map<string, Offer[]>();

describe("matching", () => {
  it("title similarity needs enough words", () => {
    expect(titleSimilarity("dog stroller", "dog stroller")).toBe(0);
    expect(titleSimilarity("Foldable dog stroller small", "foldable dog stroller for small pets")).toBeGreaterThan(0.6);
  });
  it("matches by store id, then sku, then url, then title", () => {
    const p = prod();
    expect(matchResult(r({ store: "aliexpress", external_product_id: "100000000001" }), [prod({ aliexpressProductId: "100000000001" })], none)?.reason).toBe("external_id");
    expect(matchResult(r({ ean_upc_sku: "123" }), [prod({ title: "other thing entirely", eanUpcSku: "123" })], none)?.reason).toBe("sku");
    expect(matchResult(r({ affiliate_url: "https://www.s.click.aliexpress.com/e/_a/" }), [p], none)?.reason).toBe("same_store_url");
    expect(matchResult(r(), [p], none)?.reason).toBe("title");
    expect(matchResult(r({ title: "Cat fountain automatic water dispenser" }), [p], none)).toBeNull();
  });
  it("attaches a new store to an existing product and skips already-linked ones", () => {
    const existing = [prod()];
    const offers = new Map<string, Offer[]>([["p1", [{ store: "ebay", externalProductId: "e1" } as Offer]]]);
    expect(planMerge([r({ external_product_id: "zzz", title: "Foldable dog stroller for small pets" })], existing, none)[0]!.kind).toBe("attach");
    expect(planMerge([r()], existing, offers)[0]!.kind).toBe("skip");
    expect(planMerge([r({ title: "Totally different cat tree tower", affiliate_url: "https://ebay.com/itm/9" })], existing, none)[0]!.kind).toBe("create");
  });
});

describe("offers from results", () => {
  it("hides non-ILS prices, syncs aliexpress ILS", () => {
    expect(resultToOffer(r())).toMatchObject({ price: null, priceSource: "check_on_store", currency: "USD" });
    expect(resultToOffer(r({ store: "aliexpress", currency: "ILS", price: 30 }), new Date("2026-12-21T00:00:00Z"))).toMatchObject({ price: 30, priceSource: "api_sync", lastSyncedAt: "2026-12-21T00:00:00.000Z" });
  });
});

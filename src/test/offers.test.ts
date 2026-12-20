import { describe, expect, it } from "vitest";
import { aggregateOfferLd, applyAffiliateTag, bestOffer, offerFromProduct, priceDisplay, sortOffers, type Offer } from "@/lib/offers";

const NOW = Date.parse("2026-12-20T12:00:00Z");
const mk = (o: Partial<Offer>): Offer => ({ store: "aliexpress", externalProductId: null, affiliateUrl: "https://x.com/a", price: 10, currency: "ILS", originalPrice: null, inStock: true, priceSource: "manual", lastSyncedAt: null, ...o });

describe("applyAffiliateTag", () => {
  const store = { slug: "amazon", affiliate_param: "tag", affiliate_tag: "pet-21" };
  it("appends missing param", () => {
    expect(applyAffiliateTag("https://amazon.com/dp/B0", store)).toBe("https://amazon.com/dp/B0?tag=pet-21");
    expect(applyAffiliateTag("https://amazon.com/dp/B0?a=1#x", store)).toBe("https://amazon.com/dp/B0?a=1&tag=pet-21#x");
  });
  it("never overrides an existing param or touches existing ones", () => {
    const u = "https://amazon.com/dp/B0?tag=mine&q=a%20b";
    expect(applyAffiliateTag(u, store)).toBe(u);
  });
  it("ignores missing/invalid settings and bad urls", () => {
    expect(applyAffiliateTag("https://a.com/x", { slug: "a" })).toBe("https://a.com/x");
    expect(applyAffiliateTag("https://a.com/x", { slug: "a", affiliate_param: "a b", affiliate_tag: "t" })).toBe("https://a.com/x");
    expect(applyAffiliateTag("not a url", store)).toBe("not a url");
    expect(applyAffiliateTag("http://a.com/x", store)).toBe("http://a.com/x");
  });
});

describe("priceDisplay", () => {
  it("fresh api_sync shows price with update note", () => {
    const d = priceDisplay(mk({ priceSource: "api_sync", lastSyncedAt: "2026-12-20T00:00:00Z" }), "AliExpress", NOW);
    expect(d.kind).toBe("price");
  });
  it("stale api_sync hides price", () => {
    expect(priceDisplay(mk({ priceSource: "api_sync", lastSyncedAt: "2026-12-10T00:00:00Z" }), "AliExpress", NOW)).toEqual({ kind: "check", label: "בדוק מחיר עדכני ב-AliExpress" });
  });
  it("check_on_store hides price", () => {
    expect(priceDisplay(mk({ priceSource: "check_on_store" }), "SHEIN", NOW).kind).toBe("check");
  });
  it("manual shows price", () => {
    expect(priceDisplay(mk({}), "SHEIN", NOW).kind).toBe("price");
  });
});

describe("best/sort/ld", () => {
  const offers = [
    mk({ store: "a", price: 30 }),
    mk({ store: "b", price: 20 }),
    mk({ store: "c", price: 5, priceSource: "check_on_store" }),
    mk({ store: "d", price: 1, inStock: false }),
  ];
  it("best ignores hidden and out-of-stock", () => expect(bestOffer(offers, NOW)?.store).toBe("b"));
  it("sort puts priced in-stock first", () => expect(sortOffers(offers, NOW).map((o) => o.store)).toEqual(["b", "a", "c", "d"]));
  it("AggregateOffer uses only shown prices", () => {
    const ld = aggregateOfferLd(offers, NOW)!;
    expect(ld.lowPrice).toBe(20);
    expect(ld.highPrice).toBe(30);
    expect(ld.offerCount).toBe(2);
    expect(aggregateOfferLd([mk({ priceSource: "check_on_store" })], NOW)).toBeNull();
  });
  it("synthetic offer from product", () => {
    const o = offerFromProduct({ id: "1", affiliateLink: "https://a.com", source: "ebay", price: null, originalPrice: null, aliexpressProductId: null });
    expect(o.priceSource).toBe("check_on_store");
    expect(o.store).toBe("ebay");
  });
});

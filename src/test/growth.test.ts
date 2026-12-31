import { describe, expect, it } from "vitest";
import { pickForSlots, popularityScore, select } from "@/lib/curation";
import { buildBundles } from "@/pages/BundlesPage";
import { bestProducts } from "@/pages/BestPage";
import { BEST_OF } from "@/data/bestOf";
import { aggregateOfferLd, type Offer } from "@/lib/offers";
import type { Product } from "@/types/product";

let n = 0;
const mk = (o: Partial<Product>): Product => ({
  id: `p${++n}`, aliexpressProductId: null, title: `item ${n}`, description: "", price: 10, originalPrice: null, imageUrl: "https://x/a.jpg", affiliateLink: "https://x/b",
  rating: 4, category: "toys", subcategory: "chew", petTypes: ["dogs"], colors: [], shapes: [], materials: [], originalTitle: null, source: "aliexpress", sourceLabel: null,
  createdAt: "2026-01-01", isActive: true, colorVariants: [], ...o,
} as Product);

describe("curation", () => {
  const a = mk({ rating: 3 }), b = mk({ rating: 5 }), hidden = mk({ rating: 5, isActive: false });
  it("ranks by rating and skips inactive", () => {
    expect(select([a, b, hidden], { pet: "dogs", category: "toys" }).map((p) => p.id)).toEqual([b.id, a.id]);
  });
  it("orders boost by orders", () => {
    const hot = mk({ rating: 4, extraDetails: { orders: 50000 } });
    expect(popularityScore(hot)).toBeGreaterThan(popularityScore(mk({ rating: 4 })));
  });
  it("never repeats a product across slots", () => {
    const only = mk({});
    expect(pickForSlots([only], [{ pet: "dogs", category: "toys" }, { pet: "dogs", category: "toys", sub: "chew" }])).toHaveLength(1);
  });
  it("excludes out of stock", () => {
    const x = mk({});
    expect(select([x], { pet: "dogs" }, new Set([x.id]))).toHaveLength(0);
  });
});

describe("bundles and best-of", () => {
  it("hides bundles with fewer than 2 items", () => {
    expect(buildBundles([mk({ category: "beds", subcategory: "beds" })])).toHaveLength(0);
  });
  it("shows a bundle when 2+ slots match", () => {
    const ps = [mk({ category: "beds", subcategory: "beds" }), mk({ category: "toys", subcategory: "chew" })];
    expect(buildBundles(ps).map((x) => x.bundle.slug)).toContain("puppy-starter-kit");
  });
  it("best-of picks up new matching products automatically", () => {
    const cfg = BEST_OF.find((x) => x.slug === "heavy-chewer-dog-toys")!;
    expect(bestProducts([], cfg)).toHaveLength(0);
    expect(bestProducts([mk({})], cfg)).toHaveLength(1);
  });
});

describe("product schema", () => {
  it("includes store url per offer", () => {
    const o: Offer = { store: "aliexpress", externalProductId: null, affiliateUrl: "https://s.click/x", price: 20, currency: "ILS", originalPrice: null, inStock: true, priceSource: "manual", lastSyncedAt: null };
    const ld = aggregateOfferLd([o]) as { offers: { url?: string }[] };
    expect(ld.offers[0]!.url).toBe("https://s.click/x");
  });
});

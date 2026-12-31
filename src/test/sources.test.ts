import { describe, expect, it } from "vitest";
import { activeSources, ctaLabel, detectSource, isValidSourceSlug, sourceLabel, toSourceSlug } from "@/lib/sources";
import { filterProducts, parseShopSearch } from "@/lib/catalog";
import type { Product } from "@/types/product";

describe("source detection", () => {
  it.each([
    ["https://s.click.aliexpress.com/e/_abc123", "aliexpress"],
    ["https://he.aliexpress.com/item/1005001.html?aff_fcid=x", "aliexpress"],
    ["https://onelink.shein.com/17/abc", "shein"],
    ["https://il.shein.com/Dog-bed-p-123.html", "shein"],
    ["https://www.ebay.com/itm/123?mkcid=1", "ebay"],
    ["https://ebay.to/3abc", "ebay"],
    ["https://www.amazon.com/dp/B000?tag=me-20", "amazon"],
    ["https://amzn.to/3xyz", "amazon"],
    ["https://www.banggood.com/x.html?p=1", "banggood"],
    ["https://www.dhgate.com/product/x.html", "dhgate"],
    ["https://ksp.co.il/web/item/123", "ksp"],
  ])("%s -> %s", (url, slug) => expect(detectSource(url)?.slug).toBe(slug));
  it("returns null for unknown or invalid links and never rewrites them", () => {
    expect(detectSource("https://zara.com/x")).toBeNull();
    expect(detectSource("not a url")).toBeNull();
    expect(detectSource("https://evil.test/aliexpress.com")).toBeNull();
    expect(detectSource("https://aliexpress.com.evil.test/")).toBeNull();
  });
  it("labels, slugs and CTA", () => {
    expect(ctaLabel("shein")).toBe("לרכישה ב-SHEIN");
    expect(ctaLabel("temu", "Temu")).toBe("לרכישה ב-Temu");
    expect(ctaLabel("mystery")).toBe("לצפייה במוצר");
    expect(sourceLabel("my-store")).toBe("My Store");
    expect(toSourceSlug("Temu Israel!")).toBe("temu-israel");
    expect(isValidSourceSlug("temu-israel")).toBe(true);
    expect(isValidSourceSlug("")).toBe(false);
    expect(isValidSourceSlug("Bad Slug")).toBe(false);
  });
});

const p = (id: string, source: string): Product => ({
  id, aliexpressProductId: null, title: id, description: "", price: 100, originalPrice: null, imageUrl: "", affiliateLink: "https://x.test/", rating: null,
  category: "toys", subcategory: "chew", petTypes: ["dogs"], colors: [], shapes: [], materials: [], originalTitle: null, source, sourceLabel: null,
  createdAt: "", isActive: true, colorVariants: [],
});

describe("source filter", () => {
  const all = [p("a", "aliexpress"), p("b", "aliexpress"), p("c", "shein")];
  it("lists only sources with products and filters by them", () => {
    expect(activeSources(all).map((s) => [s.slug, s.count])).toEqual([["aliexpress", 2], ["shein", 1]]);
    expect(filterProducts(all, { source: "shein" }).map((x) => x.id)).toEqual(["c"]);
    expect(filterProducts(all, { category: "toys" })).toHaveLength(3);
  });
  it("accepts a source from the URL only when it is a valid slug", () => {
    expect(parseShopSearch({ source: "SHEIN" }).source).toBe("shein");
    expect(parseShopSearch({ source: "<script>" }).source).toBeUndefined();
  });
});

import { shopMeta } from "@/lib/seo";
describe("shop head", () => {
  it("is unique per pet/category", () => {
    expect(shopMeta({}).title).toContain("חנות");
    const a = shopMeta({ pet: "dogs", category: "toys" });
    const b = shopMeta({ pet: "cats", category: "toys" });
    expect(a.title).not.toBe(b.title);
    expect(a.title).toContain("כלבים");
  });
});

import { SITE_URL, absUrl } from "@/lib/site";
import { articleHead, productHead, shopHead } from "@/lib/seo";
import { trackAffiliateClick } from "@/lib/analytics";
describe("domain, canonical, analytics", () => {
  it("uses www.ourpetpath.com by default", () => {
    expect(SITE_URL).toBe("https://www.ourpetpath.com");
    expect(absUrl("/x")).toBe("https://www.ourpetpath.com/x");
  });
  it("heads carry absolute canonical and og:url", () => {
    const pr = productHead({ id: "p1", title: "T", description: "", imageUrl: "", price: 1, rating: null });
    expect(pr.links?.[0]?.href).toBe("https://www.ourpetpath.com/product/p1");
    expect(JSON.stringify(pr.meta)).toContain("og:url");
    const sh = shopHead({ pet: "dogs", category: "toys" });
    expect(sh.links?.[0]?.href).toBe("https://www.ourpetpath.com/shop?pet=dogs&category=toys");
    const a = articleHead({ id: "a1", titleHe: "כ", title: "t", excerptHe: "ת", excerpt: "", author: "", date: "2026-01-01", readTime: 1, category: "dogs", image: "", content: [] });
    expect(a.links?.[0]?.href).toBe("https://www.ourpetpath.com/articles/a1");
  });
  it("affiliate click tracking is safe without gtag and sends an event with it", () => {
    const g = globalThis as unknown as { window: unknown };
    g.window = { location: { pathname: "/shop" } };
    expect(() => trackAffiliateClick({ productId: "1" })).not.toThrow();
    const calls: unknown[][] = [];
    const consent = (choice: string) => ({ getItem: (k: string) => (k === "opp_consent" ? JSON.stringify({ choice }) : null) });
    g.window = { location: { pathname: "/product/1" }, localStorage: consent("essential"), gtag: (...a: unknown[]) => { calls.push(a); } };
    trackAffiliateClick({ productId: "1", source: "shein" });
    expect(calls).toHaveLength(0); // ללא הסכמה לאנליטיקס לא נשלח אירוע
    g.window = { location: { pathname: "/product/1" }, localStorage: consent("all"), gtag: (...a: unknown[]) => { calls.push(a); } };
    trackAffiliateClick({ productId: "1", productName: "n", source: "shein", offerType: "best_price" });
    expect(calls[0]?.[0]).toBe("event");
    expect(calls[0]?.[1]).toBe("affiliate_click");
    expect(calls[0]?.[2]).toMatchObject({ store: "shein", product_id: "1", offer_type: "best_price" });
  });

  it("never tracks on /admin or /ADMIN pages", () => {
    const g = globalThis as unknown as { window: unknown };
    for (const path of ["/admin", "/ADMIN/products", "/Admin"]) {
      const calls: unknown[][] = [];
      g.window = { location: { pathname: path }, localStorage: { getItem: () => JSON.stringify({ choice: "all" }) }, gtag: (...a: unknown[]) => { calls.push(a); } };
      trackAffiliateClick({ productId: "1", source: "shein" });
      expect(calls).toHaveLength(0);
    }
  });
});

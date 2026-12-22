import { describe, expect, it } from "vitest";
import { shopHead, isFilteredShop, articleHead } from "@/lib/seo";
import { hrefFor } from "@/lib/site-nav";

describe("seo crawl hygiene", () => {
  it("noindex,follow for filtered shop, canonical stays clean", () => {
    const h = shopHead({ pet: "dogs", q: "x", sort: "price" } as never);
    expect(h.meta.some((m) => (m as { name?: string }).name === "robots")).toBe(true);
    expect(h.links[0]!.href).toBe("https://www.ourpetpath.com/shop?pet=dogs");
    expect(isFilteredShop({ pet: "dogs" })).toBe(false);
    expect(shopHead({ pet: "dogs" }).meta.some((m) => (m as { name?: string }).name === "robots")).toBe(false);
  });
  it("nav keys map to real hrefs", () => {
    expect(hrefFor("shop:dogs")).toBe("/shop?pet=dogs");
    expect(hrefFor("article:a1")).toBe("/articles/a1");
    expect(hrefFor("academy")).toBe("/academy");
  });
  it("article ld uses real modified date and no rating", () => {
    const h = articleHead({ id: "a", title: "t", titleHe: "כותרת", excerpt: "e", excerptHe: "תקציר", author: "דנה", date: "2026-01-01", updatedAt: "2026-02-01", readTime: 3, category: "dogs", image: "", content: [] } as never);
    const ld = JSON.parse(h.scripts![0]!.children);
    expect(ld.dateModified).toBe("2026-02-01");
    expect(ld.author["@type"]).toBe("Person");
    expect(JSON.stringify(ld)).not.toMatch(/aggregateRating|reviewCount/);
  });
});

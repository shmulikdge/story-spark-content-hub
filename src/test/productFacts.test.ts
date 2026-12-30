import { describe, expect, it } from "vitest";
import { galleryItems, hasOptions, productFacts } from "@/lib/productFacts";
import type { Product } from "@/types/product";

const base = { id: "1", aliexpressProductId: null, title: "t", description: "", price: 10, originalPrice: null, imageUrl: "https://i/main.jpg", affiliateLink: "https://x", rating: null, category: "travel", subcategory: "gps", petTypes: ["dogs"], colors: ["black"], shapes: [], materials: [], originalTitle: null, source: "aliexpress", sourceLabel: null, createdAt: "", isActive: true, colorVariants: [] } as unknown as Product;

describe("product facts and gallery", () => {
  it("only real facts, no placeholders", () => {
    const f = productFacts(base);
    expect(f.map((x) => x.label)).toEqual(expect.arrayContaining(["מתאים ל", "צבעים", "חנות"]));
    expect(f.find((x) => x.label === "חומר")).toBeUndefined();
    expect(f.find((x) => x.label === "דירוג בחנות")).toBeUndefined();
  });
  it("gallery merges main, api images and color images without duplicates", () => {
    const p = { ...base, galleryImages: ["https://i/main.jpg", "https://i/2.jpg"], colorVariants: [{ color: "red", label: "אדום", imageUrl: "https://i/red.jpg" }, { color: "black", label: "שחור" }] } as unknown as Product;
    expect(galleryItems(p).map((x) => x.url)).toEqual(["https://i/main.jpg", "https://i/2.jpg", "https://i/red.jpg"]);
    expect(hasOptions(p)).toBe(true);
    expect(hasOptions(base)).toBe(false);
  });
});

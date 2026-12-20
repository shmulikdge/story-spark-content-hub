import { describe, expect, it } from "vitest";
import { clicksByStore, productGaps, topProducts } from "@/lib/adminStats";
import { GUIDES, faqLd, guideFor } from "@/data/categoryGuides";
import { validateImageFile } from "@/components/admin/ImageUploader";
import { relatedArticles } from "@/lib/related";
import { shopHead } from "@/lib/seo";
import type { Product } from "@/types/product";
import type { Article } from "@/types";

const p = (o: Partial<Product>) => ({ id: "1", title: "t", imageUrl: "x", isActive: true, petTypes: ["dogs"], category: "beds", subcategory: "beds", ...o }) as Product;

describe("admin stats", () => {
  const rows = [{ source_slug: "a", product_id: "1", product_name: "P1" }, { source_slug: "a", product_id: "1", product_name: "P1" }, { source_slug: "b", product_id: null, product_name: null }];
  it("groups", () => {
    expect(clicksByStore(rows)).toEqual([{ store: "a", clicks: 2 }, { store: "b", clicks: 1 }]);
    expect(topProducts(rows)).toEqual([{ id: "1", name: "P1", clicks: 2 }]);
  });
  it("finds gaps among active products only", () => {
    const g = productGaps([p({ id: "1", imageUrl: "" }), p({ id: "2", isActive: false, imageUrl: "" }), p({ id: "3", summaryHe: "x" })], new Set(["3"]));
    expect(g.noImage.map((x) => x.id)).toEqual(["1"]);
    expect(g.noOffers.map((x) => x.id)).toEqual(["1"]);
    expect(g.noSeo.map((x) => x.id)).toEqual(["1"]);
  });
});

describe("guides + faq", () => {
  it("covers niche pets and valid FAQPage", () => {
    for (const k of ["birds", "rodents", "fish"]) expect(GUIDES[k]!.faq.length).toBeGreaterThanOrEqual(3);
    const ld = faqLd(GUIDES["fish"]!);
    expect(ld["@type"]).toBe("FAQPage");
    expect(ld.mainEntity[0]!.acceptedAnswer.text.length).toBeGreaterThan(10);
  });
  it("default guide is smart gear, unknown pet none", () => {
    expect(guideFor()?.heading).toContain("חכם");
    expect(guideFor("zzz")).toBeNull();
  });
  it("shopHead emits FAQPage only without category filter", () => {
    expect(JSON.stringify(shopHead({ pet: "birds" }).scripts)).toContain("FAQPage");
    expect((shopHead({ pet: "birds", category: "toys" }) as { scripts?: unknown }).scripts).toBeUndefined();
  });
});

describe("images + related", () => {
  it("validates files", () => {
    expect(validateImageFile({ type: "image/png", size: 100 })).toBeNull();
    expect(validateImageFile({ type: "image/svg+xml", size: 100 })).toBeTruthy();
    expect(validateImageFile({ type: "image/jpeg", size: 6_000_000 })).toBeTruthy();
  });
  it("relates by pet and label", () => {
    const a = (id: string, category: string, titleHe: string) => ({ id, category, titleHe, excerptHe: "", date: "2026-01-01" }) as Article;
    const res = relatedArticles(p({}), [a("x", "dogs", "איך בוחרים מיטות לכלב"), a("y", "cats", "מיטות לחתול"), a("z", "dogs", "אילוף")]);
    expect(res.map((r) => r.id)).toEqual(["x"]);
  });
});

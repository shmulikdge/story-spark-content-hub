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

import { analyticsHead, GTM_ID } from "@/lib/analytics";
import { breadcrumbLd, courseHead, productCrumbs, productHead, SITE_NAME } from "@/lib/seo";
import { recommendCategories, recommendProducts, relatedCourses } from "@/lib/related";
describe("gtm, breadcrumbs, course schema, recommendations", () => {
  it("loads GTM once, standard snippet, no gtag.js alongside", () => {
    expect(GTM_ID).toBe("GTM-T99NHZ3Z");
    const scripts = analyticsHead().scripts as { src?: string; children?: string }[];
    expect(scripts).toHaveLength(1);
    expect(scripts[0]!.children).toContain("gtm.start");
    expect(scripts[0]!.children).toContain("GTM-T99NHZ3Z");
    expect(scripts.some((s) => s.src?.includes("gtag/js"))).toBe(false);
  });
  it("breadcrumb: home > category > product", () => {
    const c = productCrumbs({ id: "p", title: "מיטה", category: "beds" });
    expect(c.map((x) => x.name)).toEqual(["בית", "מיטות ומנוחה", "מיטה"]);
    expect(breadcrumbLd(c).itemListElement[2]!.item).toBe("https://www.ourpetpath.com/product/p");
  });
  it("product JSON-LD has AggregateOffer + BreadcrumbList and no invented ratings", () => {
    const h = productHead({ id: "p", title: "T", description: "", imageUrl: "", price: 5, rating: 4.8, category: "beds", offers: [{ store: "a", externalProductId: null, affiliateUrl: "https://a.com", price: 10, currency: "ILS", originalPrice: null, inStock: true, priceSource: "manual", lastSyncedAt: null }] });
    const all = JSON.stringify(h.scripts);
    expect(all).toContain("AggregateOffer");
    expect(all).toContain("BreadcrumbList");
    expect(all).not.toContain("aggregateRating");
    expect(SITE_NAME).toBe("Our Pet Path");
  });
  it("course: VideoObject only with an upload date, else Course", () => {
    const base = { slug: "s", title: "קורס", description: "d", thumbnail: "https://i.com/a.jpg", lessonCount: 3 };
    expect(JSON.stringify(courseHead({ ...base, kind: "video", uploadDate: "2026-01-01" }).scripts)).toContain("VideoObject");
    expect(JSON.stringify(courseHead({ ...base, kind: "video" }).scripts)).toContain('\\"Course\\"');
    expect(courseHead({ ...base, kind: "course" }).links?.[0]?.href).toBe("https://www.ourpetpath.com/academy/s");
  });
  it("recommends only relevant items", () => {
    const prods = [{ id: "1", isActive: true, petTypes: ["dogs"], category: "beds", subcategory: "beds", createdAt: "2026" }, { id: "2", isActive: true, petTypes: ["cats"], category: "beds", subcategory: "beds", createdAt: "2026" }, { id: "3", isActive: true, petTypes: ["dogs"], category: "toys", subcategory: "x", createdAt: "2026" }] as never;
    expect(recommendProducts({ pet: "dogs", text: "איך בוחרים מיטות מנוחה לכלב" }, prods).map((p) => p.id)).toEqual(["1"]);
    expect(recommendCategories({ pet: "dogs", text: "איך בוחרים מיטות לכלב" })[0]!.category).toBe("beds");
    expect(relatedCourses({ petTypes: ["dogs"], category: "beds", subcategory: "beds" }, [{ id: "a", category: "dogs", titleHe: "מיטות לכלב", descriptionHe: "" }, { id: "b", category: "cats", titleHe: "מיטות", descriptionHe: "" }] as never).map((c) => c.id)).toEqual(["a"]);
  });
});

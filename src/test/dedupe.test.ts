import { describe, expect, it } from "vitest";
import { canonicalUrl, exactDuplicateGroups, findExactDuplicate, normalizeTitleKey, pairKey, similarClusters, type DedupeRow } from "@/lib/dedupe";

const row = (id: string, title: string, extra: Partial<DedupeRow> = {}): DedupeRow => ({ id, title, source: "aliexpress", externalIds: [], urls: [], ...extra });

describe("canonicalUrl", () => {
  it("strips tracking, www, hash and reduces store item URLs to the id", () => {
    expect(canonicalUrl("https://www.aliexpress.com/item/1005001234567890.html?spm=a2g0o&aff_fcid=x#r")).toBe("aliexpress.com/item/1005001234567890");
    expect(canonicalUrl("https://he.aliexpress.com/item/1005001234567890.html")).toBe("aliexpress.com/item/1005001234567890");
    expect(canonicalUrl("https://www.ebay.com/itm/Dog-Bed/123456789012?campid=5&hash=item1")).toBe("ebay.com/itm/123456789012");
    expect(canonicalUrl("https://shop.example.com/p/1/?utm_source=a&color=red")).toBe("shop.example.com/p/1?color=red");
    expect(canonicalUrl("javascript:alert(1)")).toBeNull();
  });
});

describe("exact duplicates", () => {
  it("normalizes titles", () => expect(normalizeTitleKey("  Dog  Bed!! — XL 🐶 ")).toBe("dog bed xl"));
  it("blocks on external id, canonical url and identical normalized title", () => {
    const existing = [row("a", "Soft Dog Bed Large", { externalIds: [{ store: "ebay", id: "123456789012" }], urls: ["https://www.ebay.com/itm/123456789012?campid=1"] })];
    expect(findExactDuplicate(row("n1", "other", { externalIds: [{ store: "ebay", id: "123456789012" }] }), existing)?.reason).toBe("external_id");
    expect(findExactDuplicate(row("n2", "other", { urls: ["https://ebay.com/itm/x/123456789012"] }), existing)?.reason).toBe("url");
    expect(findExactDuplicate(row("n3", "soft dog bed, LARGE!"), existing)?.reason).toBe("title");
    expect(findExactDuplicate(row("n4", "Cat Toy Ball"), existing)).toBeNull();
    expect(findExactDuplicate(row("a", "soft dog bed large"), existing)).toBeNull(); // לא כפילות של עצמו
  });
  it("does not treat short generic titles as duplicates", () => {
    expect(findExactDuplicate(row("x", "Dog toy"), [row("y", "Dog toy")])).toBeNull();
  });
  it("groups transitively", () => {
    const g = exactDuplicateGroups([
      row("1", "alpha product name long", { externalIds: [{ store: "ebay", id: "111111111111" }] }),
      row("2", "beta something else here", { externalIds: [{ store: "ebay", id: "111111111111" }], urls: ["https://x.com/p/9"] }),
      row("3", "gamma totally different one", { urls: ["https://www.x.com/p/9/"] }),
      row("4", "unrelated thing entirely here"),
    ]);
    expect(g).toHaveLength(1);
    expect(g[0]!.ids.sort()).toEqual(["1", "2", "3"]);
  });
});

describe("similar clusters", () => {
  const r = (id: string, title: string, price: number | null, sub = "brushes", category = "grooming") => ({ id, title, originalTitle: null, category, subcategory: sub, price });
  it("groups two hair brushes with minor variations in the same category and price band", () => {
    const c = similarClusters([
      r("1", "מברשת שיער לכלבים עם ידית נוחה שחור", 32), r("2", "מברשת שיער לכלבים עם ידית נוחה ורוד", 38),
      r("3", "מברשת מיוחדת גדולה", 200, "care"), r("4", "Slicker brush for dogs long hair", 35),
    ]);
    expect(c).toHaveLength(1);
    expect(c[0]!.rows.map((x) => x.id).sort()).toEqual(["1", "2"]);
  });
  it("never crosses primary categories", () => {
    expect(similarClusters([r("1", "Soft dog bed large grey", 50, "beds", "beds"), r("2", "Soft dog bed large grey", 50, "bowls", "food")])).toHaveLength(0);
  });
  it("respects ignored pairs", () => {
    const rows = [r("1", "מברשת שיער לכלבים עם ידית נוחה שחור", 32), r("2", "מברשת שיער לכלבים עם ידית נוחה ורוד", 38)];
    expect(similarClusters(rows, new Set([pairKey("1", "2")]))).toHaveLength(0);
  });
  it("does not group same-type items with far prices and low overlap", () => {
    expect(similarClusters([r("1", "Pet grooming glove massage", 20), r("2", "Electric deshedding pro kit brush", 180)])).toHaveLength(0);
  });
});

import { describe, expect, it } from "vitest";
import { CSV_COLUMNS, csvToRows, findDuplicate, parseCsv, planImport, rowToOffer, toCsv, type CsvRow } from "@/lib/catalogIo";
import type { Product } from "@/types/product";

const blank = () => Object.fromEntries(CSV_COLUMNS.map((c) => [c, ""])) as CsvRow;
const prod = (o: Partial<Product>): Product => ({ id: "11111111-1111-1111-1111-111111111111", aliexpressProductId: null, title: "מיטה אורטופדית לכלב", description: "", price: 10, originalPrice: null, imageUrl: "", affiliateLink: "https://s.click.aliexpress.com/e/_abc", rating: null, category: "beds", subcategory: "beds", petTypes: ["dogs"], colors: [], shapes: [], materials: [], originalTitle: null, source: "aliexpress", sourceLabel: null, createdAt: "", isActive: true, colorVariants: [], ...o });

describe("csv", () => {
  it("round-trips quotes, commas, newlines and Hebrew", () => {
    const r = { ...blank(), title: 'שם, עם "מרכאות"\nושורה', affiliate_url: "https://a.com/x?a=1,2" };
    const text = toCsv([r]);
    expect(text.startsWith("\uFEFF")).toBe(true);
    const back = csvToRows(text);
    expect(back.missing).toEqual([]);
    expect(back.rows[0].title).toBe(r.title);
    expect(back.rows[0].affiliate_url).toBe(r.affiliate_url);
  });
  it("neutralises formulas", () => {
    expect(toCsv([{ ...blank(), title: "=HYPERLINK(1)" }])).toContain("'=HYPERLINK(1)");
  });
  it("handles CRLF and missing columns", () => {
    expect(parseCsv("a,b\r\n1,2\r\n")).toEqual([["a", "b"], ["1", "2"]]);
    expect(csvToRows("title\nx").missing).toEqual(["affiliate_url"]);
  });
});

describe("duplicates + plan", () => {
  const existing = [prod({})];
  it("detects by url, id, title", () => {
    expect(findDuplicate({ affiliateUrl: "https://www.s.click.aliexpress.com/e/_abc/" }, existing)?.reason).toBe("affiliate_url");
    expect(findDuplicate({ id: existing[0].id }, existing)?.reason).toBe("id");
    expect(findDuplicate({ title: "מיטה  אורטופדית, לכלב!" }, existing)?.reason).toBe("title");
    expect(findDuplicate({ title: "משהו אחר לגמרי כאן" }, existing)).toBeNull();
  });
  it("groups rows per product and validates", () => {
    const a = { ...blank(), title: "חדש לגמרי מוצר", category: "beds", store: "amazon", affiliate_url: "https://amazon.com/x", price: "5" };
    const b = { ...a, store: "ebay", affiliate_url: "http://ebay.com/y" };
    const plan = planImport([a, b], existing);
    expect(plan).toHaveLength(1);
    expect(plan[0].existing).toBeNull();
    expect(plan[0].errors.join()).toContain("קישור לא תקין");
    expect(planImport([{ ...a, category: "zzz" }], existing)[0].errors.join()).toContain("קטגוריה");
  });
  it("rowToOffer hides price for check_on_store", () => {
    expect(rowToOffer({ ...blank(), store: "temu", affiliate_url: "https://temu.com/a", price: "9", price_source: "check_on_store" })?.price).toBeNull();
    expect(rowToOffer({ ...blank(), store: "", affiliate_url: "https://x" })).toBeNull();
  });
});

import { applyMapping, guessMapping } from "@/lib/catalogIo";
describe("column mapping", () => {
  const table = [["Name", "Url", "CurrentPrice", "Gtin", "ImageUrl", "Category", "CampaignName"], ["Dog Stroller", "https://imp.i1/x", "$99.90", "0123", "https://i.com/a.jpg", "Pets", "Acme"]];
  it("guesses impact headers", () => {
    const m = guessMapping(table[0]!);
    expect(m).toMatchObject({ title: 0, affiliate_url: 1, price: 2, ean_upc_sku: 3, image_url: 4 });
  });
  it("applies mapping with default store, unknown store falls back, SKU becomes external id", () => {
    const rows = applyMapping(table, { ...guessMapping(table[0]!), store: 6 }, { store: "impact", knownStores: new Set(["impact", "ebay"]) });
    expect(rows[0]).toMatchObject({ title: "Dog Stroller", store: "impact", price: "99.90", external_product_id: "0123", category: "", price_source: "manual" });
  });
});

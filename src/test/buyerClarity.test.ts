import { describe, expect, it } from "vitest";
import { buildImportAlert, detectWirelessKeywords } from "../../supabase/functions/_shared/importAlert";
import { dedupeImages, hiResUrl } from "../../supabase/functions/_shared/images";
import { normalizeVariants, variantsFromEbayGroup } from "../../supabase/functions/_shared/variants";
import { israelImportEstimate, importEstimateText } from "@/lib/israelImport";

describe("import alert", () => {
  it("detects wireless keywords with word boundaries", () => {
    expect(detectWirelessKeywords("GPS Tracker 4G LTE SIM Dog Collar WiFi Bluetooth 433MHz")).toEqual(["GPS", "4G", "LTE", "SIM", "WiFi", "Bluetooth", "RF"]);
    expect(detectWirelessKeywords("Simple surf dog toy, simmer pot, platform")).toEqual([]);
    expect(detectWirelessKeywords("Remote radio transmitter training collar")).toEqual(["משדר", "רדיו"]);
  });
  it("builds a concise Hebrew alert or null", () => {
    const a = buildImportAlert("Dog GPS collar 4G")!;
    expect(a).toContain("משרד התקשורת");
    expect(a).toContain("יבוא אישי");
    expect(a).toContain("מסחרי");
    expect(buildImportAlert("Soft dog bed")).toBeNull();
    expect(buildImportAlert("Laser pointer cat toy")).toContain("לייזר");
  });
});

describe("images", () => {
  it("upgrades AliExpress and eBay thumbnails and dedupes sizes", () => {
    expect(hiResUrl("https://ae01.alicdn.com/kf/Sabc123.jpg_640x640.jpg")).toBe("https://ae01.alicdn.com/kf/Sabc123.jpg");
    expect(hiResUrl("https://ae01.alicdn.com/kf/Sabc123.jpg_220x220q75.jpg_.webp")).toBe("https://ae01.alicdn.com/kf/Sabc123.jpg");
    expect(hiResUrl("//ae01.alicdn.com/kf/Sx.png")).toBe("https://ae01.alicdn.com/kf/Sx.png");
    expect(hiResUrl("https://i.ebayimg.com/images/g/AbC/s-l225.jpg")).toBe("https://i.ebayimg.com/images/g/AbC/s-l1600.jpg");
    expect(dedupeImages([
      "https://ae01.alicdn.com/kf/Sabc123.jpg", "https://ae01.alicdn.com/kf/Sabc123.jpg_640x640.jpg", "http://insecure.com/a.jpg", null, "https://ae01.alicdn.com/kf/Sdef.jpg",
    ])).toEqual(["https://ae01.alicdn.com/kf/Sabc123.jpg", "https://ae01.alicdn.com/kf/Sdef.jpg"]);
  });
});

describe("variants", () => {
  it("normalizes generic variants and drops attribute-less/duplicate rows", () => {
    const v = normalizeVariants([
      { color: "Red", size: "M", price: 30, stock: 4, imageUrl: "https://x.com/r.jpg", sku: "A1" },
      { color: "Red", size: "M", sku: "A1" },
      { sku: "ZZ", price: 5 },
      { color: "Blue", stock: 0 },
    ]);
    expect(v).toEqual([
      { color: "Red", size: "M", sku: "A1", imageUrl: "https://x.com/r.jpg", price: 30, stock: 4, inStock: true },
      { color: "Blue", stock: 0, inStock: false },
    ]);
  });
  it("maps an eBay item group", () => {
    const v = variantsFromEbayGroup({ items: [{ itemId: "v1|1|2", localizedAspects: [{ name: "Color", value: "Green" }, { name: "Size", value: "L" }], price: { value: "12", currency: "ILS" }, image: { imageUrl: "https://i.ebayimg.com/a.jpg" }, estimatedAvailabilities: [{ estimatedAvailabilityStatus: "IN_STOCK", estimatedRemainingQuantity: 3 }], itemAffiliateWebUrl: "https://rover.ebay.com/x" }] });
    expect(v[0]).toMatchObject({ color: "Green", size: "L", price: 12, stock: 3, inStock: true, affiliateUrl: "https://rover.ebay.com/x" });
  });
});

describe("Israel import estimate", () => {
  it("is exempt up to $75, VAT-only to $500, and non-numeric above", () => {
    expect(israelImportEstimate({ priceIls: 200 }).kind).toBe("exempt");
    const e = israelImportEstimate({ priceIls: 400, shippingIls: 50 });
    expect(e).toMatchObject({ kind: "vat", shippingKnown: true, vatIls: 81 });
    expect(importEstimateText(e)).toContain("₪81");
    expect(israelImportEstimate({ priceIls: 400 })).toMatchObject({ kind: "vat", shippingKnown: false, vatIls: 72 });
    expect(israelImportEstimate({ priceIls: 3000 }).kind).toBe("high_value");
    expect(israelImportEstimate({ priceIls: null }).kind).toBe("unknown");
    expect(importEstimateText({ kind: "unknown" })).toBeNull();
  });
});

import { parseEbayDetails } from "../../supabase/functions/refresh-product-details/ebay";
describe("eBay details", () => {
  it("collects deduped hi-res images, ILS-only shipping cost, and a same-host group link", () => {
    const d = parseEbayDetails({
      image: { imageUrl: "https://i.ebayimg.com/images/g/AAA/s-l225.jpg" },
      additionalImages: [{ imageUrl: "https://i.ebayimg.com/images/g/AAA/s-l500.jpg" }, { imageUrl: "https://i.ebayimg.com/images/g/BBB/s-l500.jpg" }],
      shippingOptions: [{ shippingCost: { value: "9", currency: "USD" }, minEstimatedDeliveryDate: "2026-12-27T00:00:00Z", maxEstimatedDeliveryDate: "2027-01-03T00:00:00Z" }],
      itemGroupHref: "https://api.ebay.com/buy/browse/v1/item/get_items_by_item_group?item_group_id=1",
    }, Date.parse("2026-12-20T00:00:00Z"));
    expect(d.images).toEqual(["https://i.ebayimg.com/images/g/AAA/s-l1600.jpg", "https://i.ebayimg.com/images/g/BBB/s-l1600.jpg"]);
    expect(d.shipping).toEqual({ cost: null, daysMin: 7, daysMax: 14 });
    expect(d.groupHref).toContain("item_group_id=1");
    expect(parseEbayDetails({ itemGroupHref: "https://evil.com/x" }).groupHref).toBeNull();
  });
});

import { previewVariant, productShipping, SHIPPING_UNKNOWN } from "@/lib/productView";
import { galleryItems } from "@/lib/productFacts";
import type { Product } from "@/types/product";

describe("live variant selection helpers", () => {
  const vs = [
    { color: "Red", size: "S", affiliateUrl: "https://a/1", price: 10, imageUrl: "https://i/red.jpg", stock: 0, inStock: false },
    { color: "Red", size: "M", affiliateUrl: "https://a/2", price: 12, imageUrl: "https://i/red.jpg" },
    { color: "Blue", size: "M", affiliateUrl: "https://a/3", price: 14, imageUrl: "https://i/blue.jpg" },
  ];
  it("previews after a partial choice and returns nothing with no choice", () => {
    expect(previewVariant(vs, {})).toBeUndefined();
    expect(previewVariant(vs, { color: "Blue" })?.imageUrl).toBe("https://i/blue.jpg");
    expect(previewVariant(vs, { color: "Red", size: "S" })?.inStock).toBe(false);
    expect(previewVariant(vs, { color: "Green" })).toBeUndefined();
  });
  it("gallery includes variant images without duplicates", () => {
    const p = { imageUrl: "https://i/main.jpg", galleryImages: ["https://i/red.jpg_640x640.jpg".replace("_640x640.jpg", "")], colorVariants: [], variants: vs } as unknown as Product;
    expect(galleryItems(p).map((g) => g.url)).toEqual(["https://i/main.jpg", "https://i/red.jpg", "https://i/blue.jpg"]);
  });
  it("shipping: offer first, then product snapshot, otherwise honest unknown (never invented)", () => {
    expect(productShipping({}, null).view).toEqual({ known: false, label: SHIPPING_UNKNOWN });
    expect(productShipping({ shippingCostIls: 15, shippingDaysMin: 7, shippingDaysMax: 14 }, null).view).toMatchObject({ known: true, days: "7–14 ימים" });
    const r = productShipping({ shippingCostIls: 99 }, { shippingCost: 0, shippingDaysMin: null, shippingDaysMax: 10 });
    expect(r.costIls).toBe(0);
    expect(r.view).toMatchObject({ known: true, cost: "משלוח חינם", days: "עד 10 ימים" });
  });
});

import { describe, expect, it } from "vitest";
import { clampQty, estimatedTotal, matchVariant, shippingView, SHIPPING_UNKNOWN, variantOptions } from "@/lib/productView";

describe("shippingView", () => {
  it("null everywhere => checkout message, never 'free'", () => {
    expect(shippingView({})).toEqual({ known: false, label: SHIPPING_UNKNOWN });
    expect(shippingView({ shippingCost: null, shippingDaysMin: null, shippingDaysMax: null })).toMatchObject({ known: false });
  });
  it("free only when cost is exactly 0", () => {
    expect(shippingView({ shippingCost: 0, shippingDaysMin: 7, shippingDaysMax: 14 })).toEqual({ known: true, cost: "משלוח חינם", days: "7–14 ימים" });
    const v = shippingView({ shippingCost: null, shippingDaysMin: 7, shippingDaysMax: 14 });
    expect(v).toEqual({ known: true, cost: null, days: "7–14 ימים" });
  });
});
describe("quantity and variants", () => {
  it("clamps quantity and estimates only with a base price", () => {
    expect(clampQty(0)).toBe(1); expect(clampQty(500)).toBe(99); expect(clampQty(NaN)).toBe(1);
    expect(estimatedTotal(19.9, 3)).toBe(59.7);
    expect(estimatedTotal(null, 3)).toBeNull();
  });
  it("only verified https variants; exact match required", () => {
    const o = variantOptions([{ size: "S", color: "black", affiliateUrl: "https://a/1" }, { size: "M", color: "black", affiliateUrl: "https://a/2" }, { size: "L", color: "red", affiliateUrl: "http://bad" }]);
    expect(o.size).toEqual(["S", "M"]);
    expect(matchVariant(o.variants, { size: "M", color: "black" })?.affiliateUrl).toBe("https://a/2");
    expect(matchVariant(o.variants, { size: "M" })).toBeUndefined();
    expect(matchVariant(o.variants, { size: "S", color: "red" })).toBeUndefined();
  });
});

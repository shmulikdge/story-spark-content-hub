import type { Offer } from "@/lib/offers";
import type { ProductVariant } from "@/types/product";
import { formatPrice } from "@/lib/format";

export const SHIPPING_UNKNOWN = "משלוח וזמן אספקה סופיים בקופת החנות";

export type ShippingView = { known: false; label: string } | { known: true; cost: string | null; days: string | null };

/** משלוח להצגה. null בכל השדות = הודעת "בקופת החנות". "חינם" רק כש-shippingCost === 0 בפועל. */
export function shippingView(o: Pick<Offer, "shippingCost" | "shippingDaysMin" | "shippingDaysMax">): ShippingView {
  const cost = o.shippingCost ?? null, min = o.shippingDaysMin ?? null, max = o.shippingDaysMax ?? null;
  if (cost === null && min === null && max === null) return { known: false, label: SHIPPING_UNKNOWN };
  const costText = cost === null ? null : cost === 0 ? "משלוח חינם" : `משלוח ${formatPrice(cost)}`;
  let days: string | null = null;
  if (min !== null && max !== null) days = min === max ? `${min} ימים` : `${min}–${max} ימים`;
  else if (max !== null) days = `עד ${max} ימים`;
  else if (min !== null) days = `החל מ-${min} ימים`;
  return { known: true, cost: costText, days };
}

export const clampQty = (n: number) => (Number.isFinite(n) ? Math.min(99, Math.max(1, Math.floor(n))) : 1);

/** סכום משוער לכמות. רק כשיש מחיר בסיס. לא כולל משלוח. */
export function estimatedTotal(price: number | null, qty: number): number | null {
  if (price === null || !(price >= 0)) return null;
  return Math.round(price * clampQty(qty) * 100) / 100;
}

export interface VariantChoice { size?: string; type?: string; color?: string }
const dims = ["size", "type", "color"] as const;

/** ערכים אפשריים לכל ממד, רק מתוך וריאנטים מאומתים (עם קישור https). */
export function variantOptions(variants: ProductVariant[] | null | undefined) {
  const ok = (variants ?? []).filter((v) => /^https:\/\//i.test(v.affiliateUrl));
  return {
    variants: ok,
    size: [...new Set(ok.map((v) => v.size).filter((x): x is string => !!x))],
    type: [...new Set(ok.map((v) => v.type).filter((x): x is string => !!x))],
    color: [...new Set(ok.map((v) => v.color).filter((x): x is string => !!x))],
  };
}

/** וריאנט שתואם בדיוק לכל הממדים שיש להם ערכים. אין התאמה = undefined (ואז אין שינוי בקישור). */
export function matchVariant(variants: ProductVariant[], choice: VariantChoice): ProductVariant | undefined {
  const present = dims.filter((d) => variants.some((v) => v[d]));
  if (present.some((d) => !choice[d])) return undefined;
  return variants.find((v) => present.every((d) => v[d] === choice[d]));
}

/** וריאנט לתצוגה מקדימה כבר אחרי בחירה חלקית (למשל צבע בלבד): הראשון שמתאים לכל מה שנבחר. לא משמש לקישור. */
export function previewVariant(variants: ProductVariant[], choice: VariantChoice): ProductVariant | undefined {
  const chosen = dims.filter((d) => choice[d]);
  if (!chosen.length) return undefined;
  return variants.find((v) => chosen.every((d) => v[d] === choice[d]));
}

/** משלוח להצגה: קודם ההצעה, ואז הנתון ברמת המוצר (מה-API). בלי נתון: null (הממשק מציג "נקבע בעמוד החנות"). */
export function productShipping(product: { shippingCostIls?: number | null; shippingDaysMin?: number | null; shippingDaysMax?: number | null }, offer?: Pick<Offer, "shippingCost" | "shippingDaysMin" | "shippingDaysMax"> | null) {
  const src = offer && (offer.shippingCost != null || offer.shippingDaysMin != null || offer.shippingDaysMax != null)
    ? { shippingCost: offer.shippingCost ?? null, shippingDaysMin: offer.shippingDaysMin ?? null, shippingDaysMax: offer.shippingDaysMax ?? null }
    : { shippingCost: product.shippingCostIls ?? null, shippingDaysMin: product.shippingDaysMin ?? null, shippingDaysMax: product.shippingDaysMax ?? null };
  const v = shippingView(src);
  return { view: v, costIls: src.shippingCost };
}

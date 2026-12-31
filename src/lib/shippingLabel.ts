import type { Offer } from "@/lib/offers";
import { bestOffer } from "@/lib/offers";
import { shippingView } from "@/lib/productView";
import type { PageLang } from "@/data/legal";

const UNKNOWN_EN = "Final shipping and delivery time shown at the store checkout";

/** תווית משלוח לפי ההצעה הטובה ביותר של המוצר. בלי נתוני משלוח אמיתיים: הודעת "בקופת החנות". */
export function shippingLabel(offers: Offer[], lang: PageLang): string | null {
  const live = offers.filter((o) => o.inStock);
  const o = bestOffer(live.length ? live : offers);
  if (!o) return null;
  const v = shippingView(o);
  if (!v.known) return lang === "en" ? UNKNOWN_EN : v.label;
  if (lang === "he") return [v.cost, v.days].filter(Boolean).join(" · ");
  const cost = o.shippingCost === null || o.shippingCost === undefined ? null : o.shippingCost === 0 ? "Free shipping" : `Shipping ${o.shippingCost} ${o.currency}`;
  const min = o.shippingDaysMin ?? null, max = o.shippingDaysMax ?? null;
  const days = min !== null && max !== null ? (min === max ? `${min} days` : `${min}–${max} days`) : max !== null ? `up to ${max} days` : min !== null ? `from ${min} days` : null;
  return [cost, days].filter(Boolean).join(" · ");
}

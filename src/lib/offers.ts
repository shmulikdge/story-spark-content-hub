import { sourceLabel } from "@/lib/sources";
import type { Product } from "@/types/product";

export type PriceSource = "api_sync" | "manual" | "check_on_store";

/** הצעה של חנות למוצר קנוני אחד. */
export interface Offer {
  id?: string;
  productId?: string;
  store: string;
  externalProductId: string | null;
  affiliateUrl: string;
  price: number | null;
  currency: string;
  originalPrice: number | null;
  inStock: boolean;
  priceSource: PriceSource;
  lastSyncedAt: string | null;
  /** משלוח: null = לא ידוע ("משלוח וזמן אספקה סופיים בקופת החנות"). 0 = חינם בפועל. */
  shippingCost?: number | null;
  shippingDaysMin?: number | null;
  shippingDaysMax?: number | null;
  shipToCountry?: string;
}

/** הגדרות שותפים לחנות (מתוך affiliate_sources). */
export interface StoreAffiliateSettings {
  slug: string;
  affiliate_param?: string | null;
  affiliate_tag?: string | null;
}

/** מחיר "טרי": סנכרון API שבוצע ב-48 השעות האחרונות. */
export const FRESH_HOURS = 48;

const PARAM_RE = /^[A-Za-z0-9_.-]{1,40}$/;

export function isValidAffiliateParam(name: string): boolean {
  return PARAM_RE.test(name);
}

/**
 * מצרף את פרמטר השותפים של החנות לקישור, רק אם הוא חסר. לא נוגע בפרמטרים קיימים ולא משנה
 * קישור שכבר מכיל את הפרמטר (כדי לא לדרוס מזהה שהוזן ידנית). קישור לא תקין מוחזר כמות שהוא.
 */
export function applyAffiliateTag(url: string, store?: StoreAffiliateSettings | null): string {
  const param = store?.affiliate_param?.trim();
  const tag = store?.affiliate_tag?.trim();
  if (!param || !tag || !isValidAffiliateParam(param)) return url;
  let u: URL;
  try {
    u = new URL(url.trim());
  } catch {
    return url;
  }
  if (u.protocol !== "https:") return url;
  if (u.searchParams.has(param)) return url;
  // מצרפים לטקסט המקורי כדי לא לקודד מחדש את הפרמטרים הקיימים
  const raw = url.trim();
  const hashAt = raw.indexOf("#");
  const base = hashAt === -1 ? raw : raw.slice(0, hashAt);
  const hash = hashAt === -1 ? "" : raw.slice(hashAt);
  const sep = base.includes("?") ? (/[?&]$/.test(base) ? "" : "&") : "?";
  return `${base}${sep}${encodeURIComponent(param)}=${encodeURIComponent(tag)}${hash}`;
}

export function isFresh(offer: Pick<Offer, "priceSource" | "lastSyncedAt">, now = Date.now()): boolean {
  if (offer.priceSource !== "api_sync" || !offer.lastSyncedAt) return false;
  const t = Date.parse(offer.lastSyncedAt);
  return Number.isFinite(t) && now - t <= FRESH_HOURS * 3600_000 && t <= now + 3600_000;
}

export type PriceDisplay =
  | { kind: "price"; price: number; originalPrice: number | null; updatedAt: string | null; note: string }
  | { kind: "check"; label: string };

/**
 * איך מציגים מחיר:
 * - api_sync טרי: מחיר + "עודכן לאחרונה".
 * - manual: מחיר + "מחיר שהוזן ידנית, ייתכן שינוי".
 * - check_on_store, api_sync ישן או חסר מחיר: מסתירים מחיר ומציגים "בדוק מחיר עדכני ב-[חנות]".
 */
export function priceDisplay(offer: Offer, storeLabel: string, now = Date.now()): PriceDisplay {
  const check: PriceDisplay = { kind: "check", label: `בדוק מחיר עדכני ב-${storeLabel}` };
  if (offer.price === null || offer.priceSource === "check_on_store") return check;
  if (offer.priceSource === "api_sync") {
    return isFresh(offer, now)
      ? { kind: "price", price: offer.price, originalPrice: offer.originalPrice, updatedAt: offer.lastSyncedAt, note: "עודכן לאחרונה" }
      : check;
  }
  return { kind: "price", price: offer.price, originalPrice: offer.originalPrice, updatedAt: null, note: "מחיר שהוזן ידנית, ייתכן שינוי באתר החנות" };
}

/** האם להציג מחיר בפועל (לצורך מיון והשוואה ול-JSON-LD). */
export function hasShownPrice(offer: Offer, now = Date.now()): boolean {
  return priceDisplay(offer, "", now).kind === "price";
}

/** ההצעה הזולה ביותר מבין אלו שיש להן מחיר מוצג ושקיימות במלאי. */
export function bestOffer(offers: Offer[], now = Date.now()): Offer | null {
  const priced = offers.filter((o) => o.inStock && o.price !== null && hasShownPrice(o, now));
  if (!priced.length) return null;
  return priced.reduce((a, b) => ((b.price as number) < (a.price as number) ? b : a));
}

/** מיון: במלאי קודם, אחר כך מחיר מוצג עולה, ואחרון הצעות בלי מחיר. */
export function sortOffers(offers: Offer[], now = Date.now()): Offer[] {
  const rank = (o: Offer) => (o.inStock ? 0 : 2) + (hasShownPrice(o, now) ? 0 : 1);
  return [...offers].sort((a, b) => rank(a) - rank(b) || (hasShownPrice(a, now) && hasShownPrice(b, now) ? (a.price as number) - (b.price as number) : 0) || a.store.localeCompare(b.store));
}

/** הצעה סינתטית ממוצר שאין לו שורות ב-product_offers (תאימות לאחור). */
export function offerFromProduct(p: Pick<Product, "id" | "affiliateLink" | "source" | "price" | "originalPrice" | "aliexpressProductId">): Offer {
  return {
    productId: p.id,
    store: p.source || "aliexpress",
    externalProductId: p.aliexpressProductId,
    affiliateUrl: p.affiliateLink,
    price: p.price,
    currency: "ILS",
    originalPrice: p.originalPrice,
    inStock: true,
    priceSource: p.price === null ? "check_on_store" : "manual",
    lastSyncedAt: null,
  };
}

export function offersOrFallback(offers: Offer[], product: Product): Offer[] {
  return offers.length ? offers : product.affiliateLink ? [offerFromProduct(product)] : [];
}

/** שורת AggregateOffer ל-JSON-LD. מחירים נכללים רק אם הם מוצגים (לא "בדוק בחנות"). */
export function aggregateOfferLd(offers: Offer[], now = Date.now()): Record<string, unknown> | null {
  const shown = offers.filter((o) => o.inStock && o.price !== null && hasShownPrice(o, now));
  if (!shown.length) return null;
  const prices = shown.map((o) => o.price as number);
  return {
    "@type": "AggregateOffer",
    priceCurrency: "ILS",
    lowPrice: Math.min(...prices),
    highPrice: Math.max(...prices),
    offerCount: shown.length,
    availability: "https://schema.org/InStock",
    offers: shown.map((o) => ({
      "@type": "Offer",
      ...(/^https:\/\//i.test(o.affiliateUrl) ? { url: o.affiliateUrl } : {}),
      price: o.price,
      priceCurrency: o.currency || "ILS",
      availability: "https://schema.org/InStock",
      seller: { "@type": "Organization", name: sourceLabel(o.store) },
    })),
  };
}

export function offerStoreLabel(o: Offer, custom?: string | null): string {
  return sourceLabel(o.store, custom);
}

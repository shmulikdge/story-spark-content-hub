import type { LiveOffer, OfferRef } from "./adapters/types.ts";

export interface OfferRow {
  id: string;
  product_id: string;
  store: string;
  external_product_id: string | null;
  affiliate_url: string;
  price: number | null;
  in_stock: boolean;
  price_source: string;
}

/** מזהה חנות מהצעות שיש להן מזהה חיצוני, מקובצות לפי חנות. */
export function groupByStore(rows: OfferRow[], enabled: Set<string>): Map<string, OfferRow[]> {
  const out = new Map<string, OfferRow[]>();
  for (const r of rows) {
    if (!enabled.has(r.store) || !r.external_product_id) continue;
    out.set(r.store, [...(out.get(r.store) ?? []), r]);
  }
  return out;
}

export const toRefs = (rows: OfferRow[]): OfferRef[] => rows.map((r) => ({ externalId: r.external_product_id!, url: r.affiliate_url }));

/** הערכים לעדכון שורת הצעה לפי תוצאת הסנכרון. "missing" = לא זמין, והמחיר הישן נשמר אך מוסתר באתר. */
export function patchFor(live: LiveOffer | "missing", nowIso: string) {
  if (live === "missing") return { in_stock: false, last_synced_at: nowIso, sync_error: null, link_status: "broken" as const, link_checked_at: nowIso };
  return {
    price: live.price,
    original_price: live.originalPrice,
    ...(live.currency ? { currency: live.currency } : {}),
    ...(live.shipping ? { shipping_cost: live.shipping.cost, shipping_days_min: live.shipping.daysMin, shipping_days_max: live.shipping.daysMax, ship_to_country: "IL" } : {}),
    in_stock: live.inStock,
    price_source: "api_sync" as const,
    last_synced_at: nowIso,
    sync_error: null,
    link_status: "ok" as const,
    link_checked_at: nowIso,
  };
}

const PRIVATE_HOST = /^(localhost|.*\.local|.*\.internal)$/i;
/** חוסם כתובות פנימיות (SSRF) לפני בדיקת קישורים: רק https לדומיין ציבורי. */
export function isSafeHttpsUrl(raw: string): boolean {
  let u: URL;
  try { u = new URL(raw); } catch { return false; }
  if (u.protocol !== "https:" || u.username || u.password) return false;
  const h = u.hostname;
  if (PRIVATE_HOST.test(h) || h.includes(":")) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return false; // כתובות IP ישירות לא מותרות
  return h.includes(".");
}

export type LinkVerdict = "ok" | "broken" | "unknown";
/** 404/410 = שבור. 2xx/3xx = תקין. חסימות בוטים (403/429) ושגיאות שרת = לא ידוע, לא מסמנים כשבור. */
export function classifyStatus(status: number): LinkVerdict {
  if (status === 404 || status === 410) return "broken";
  if (status >= 200 && status < 400) return "ok";
  return "unknown";
}

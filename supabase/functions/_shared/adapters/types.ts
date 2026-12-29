// חוזה חיפוש אחיד לכל חנות. חנות חדשה = קובץ אחד שמממש StoreSearchAdapter + שורה ב-index.ts.

/** התוצאה המנורמלת, זהה לכל החנויות. */
export interface NormalizedProduct {
  store: string;
  external_product_id: string;
  title: string;
  image_url: string;
  price: number | null;
  currency: string;
  original_price: number | null;
  /** אחוז עמלה (למשל 7 = 7%), כשהחנות מחזירה. */
  commission_rate: number | null;
  in_stock: boolean;
  affiliate_url: string;
  ean_upc_sku: string | null;
  /** משלוח: רק כשה-API מחזיר נתון אמין ליעד ship_to_country. אחרת null/חסר. לעולם לא מנחשים ולא מסמנים "משלוח חינם". */
  shipping_cost?: number | null;
  shipping_days_min?: number | null;
  shipping_days_max?: number | null;
  ship_to_country?: string;
}

/** ההצעה של חנות (החלק שלא תלוי בתוכן המוצר). מתאם חדש מחזיר NormalizedProduct שמכיל גם הצעה. */
export type NormalizedOffer = Pick<NormalizedProduct,
  "store" | "external_product_id" | "price" | "currency" | "original_price" | "in_stock" | "affiliate_url" |
  "shipping_cost" | "shipping_days_min" | "shipping_days_max" | "ship_to_country">;

export interface SearchContext {
  env: (name: string) => string | undefined;
  fetchImpl: typeof fetch;
  signal: AbortSignal;
}

export interface StoreSearchAdapter {
  store: string;
  /** שמות הסודות הנדרשים. אם אחד חסר: סטטוס not_configured. */
  requiredSecrets: string[];
  search(query: string, ctx: SearchContext): Promise<NormalizedProduct[]>;
}

export const MAX_RESULTS = 20;

const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v.replace(/[^\d.]/g, "")) : NaN;
  return Number.isFinite(n) && n >= 0 ? n : null;
};
export { num as toNumber };

/** רק https; מסיר כתובות לא תקינות. */
export function httpsUrl(v: unknown): string {
  if (typeof v !== "string") return "";
  const s = v.trim().startsWith("//") ? `https:${v.trim()}` : v.trim();
  try {
    const u = new URL(s);
    return u.protocol === "https:" ? u.toString() : "";
  } catch { return ""; }
}

/** מנרמל ומסנן: בלי כותרת, מזהה או קישור שותפים תקין התוצאה נזרקת. */
export function finalize(items: NormalizedProduct[]): NormalizedProduct[] {
  return items
    .map((p) => ({
      ...p,
      title: p.title.replace(/\s+/g, " ").trim().slice(0, 300),
      image_url: httpsUrl(p.image_url),
      affiliate_url: httpsUrl(p.affiliate_url),
      price: p.price !== null && p.price > 0 ? p.price : null,
      original_price: p.original_price !== null && p.price !== null && p.original_price > p.price ? p.original_price : null,
      currency: /^[A-Z]{3}$/.test(p.currency) ? p.currency : "ILS",
      commission_rate: p.commission_rate !== null && p.commission_rate >= 0 && p.commission_rate <= 100 ? p.commission_rate : null,
      ean_upc_sku: p.ean_upc_sku ? String(p.ean_upc_sku).trim().slice(0, 64) || null : null,
      ...cleanShipping(p),
    }))
    .filter((p) => p.title && p.external_product_id && p.affiliate_url)
    .slice(0, MAX_RESULTS);
}

/** שדות משלוח: מספרים לא שליליים בלבד, טווח ימים הגיוני. מחסיר שדות לא תקינים (null), ולא ממציא ערכים. */
export function cleanShipping(p: Pick<NormalizedProduct, "shipping_cost" | "shipping_days_min" | "shipping_days_max" | "ship_to_country">) {
  const days = (v: unknown) => (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 120 ? v : null);
  let min = days(p.shipping_days_min), max = days(p.shipping_days_max);
  if (min !== null && max !== null && min > max) { min = null; max = null; }
  const cost = typeof p.shipping_cost === "number" && Number.isFinite(p.shipping_cost) && p.shipping_cost >= 0 ? p.shipping_cost : null;
  const any = cost !== null || min !== null || max !== null;
  return { shipping_cost: cost, shipping_days_min: min, shipping_days_max: max, ...(any ? { ship_to_country: /^[A-Z]{2}$/.test(p.ship_to_country ?? "") ? p.ship_to_country : "IL" } : {}) };
}

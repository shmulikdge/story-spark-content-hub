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
}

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
    }))
    .filter((p) => p.title && p.external_product_id && p.affiliate_url)
    .slice(0, MAX_RESULTS);
}

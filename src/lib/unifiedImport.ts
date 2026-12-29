import { normTitle } from "@/lib/catalogIo";
import { autoTag, mergeAutoTags } from "@/lib/autoTagger";
import type { Offer } from "@/lib/offers";
import type { Product, ProductDraft } from "@/types/product";
import type { PetId } from "@/data/taxonomy";

/** התוצאה המנורמלת שמחזירה הפונקציה search-all-stores. */
export interface StoreResult {
  store: string;
  external_product_id: string;
  title: string;
  image_url: string;
  price: number | null;
  currency: string;
  original_price: number | null;
  commission_rate: number | null;
  in_stock: boolean;
  affiliate_url: string;
  ean_upc_sku: string | null;
  shipping_cost?: number | null;
  shipping_days_min?: number | null;
  shipping_days_max?: number | null;
  ship_to_country?: string;
}

export type StoreStatus = "ok" | "not_configured" | "error" | "timeout";
export const SEARCH_STORES = ["aliexpress", "amazon", "ebay", "impact"] as const;

export const resultKey = (r: Pick<StoreResult, "store" | "external_product_id">) => `${r.store}:${r.external_product_id}`;

const tokens = (t: string) => new Set(normTitle(t).split(" ").filter((w) => w.length >= 3));
/** דמיון כותרות (Jaccard על מילים). דורש לפחות 3 מילים בכל צד כדי לא לאחד מוצרים כלליים. */
export function titleSimilarity(a: string, b: string): number {
  const x = tokens(a), y = tokens(b);
  if (x.size < 3 || y.size < 3) return 0;
  let inter = 0;
  for (const w of x) if (y.has(w)) inter++;
  return inter / (x.size + y.size - inter);
}

export type MatchReason = "external_id" | "sku" | "same_store_url" | "title";
export interface Match { product: Product; reason: MatchReason; offerExists: boolean }

const hostPath = (u: string) => { try { const x = new URL(u); return `${x.hostname.replace(/^www\./, "")}${x.pathname}`.replace(/\/$/, ""); } catch { return u; } };

/** מזהה מוצר קיים שזהה לתוצאה: מזהה חנות, ברקוד/מק"ט, קישור, או כותרת דומה מאוד (>=0.8). */
export function matchResult(r: StoreResult, existing: Product[], offers: Map<string, Offer[]>, threshold = 0.8): Match | null {
  const offerOf = (p: Product) => (offers.get(p.id) ?? []).some((o) => o.store === r.store);
  for (const p of existing) {
    const os = offers.get(p.id) ?? [];
    if (os.some((o) => o.store === r.store && o.externalProductId === r.external_product_id) || (r.store === "aliexpress" && p.aliexpressProductId === r.external_product_id))
      return { product: p, reason: "external_id", offerExists: true };
  }
  if (r.ean_upc_sku) {
    const sku = r.ean_upc_sku.toLowerCase();
    const p = existing.find((e) => e.eanUpcSku?.toLowerCase() === sku || (offers.get(e.id) ?? []).some((o) => o.externalProductId?.toLowerCase() === sku));
    if (p) return { product: p, reason: "sku", offerExists: offerOf(p) };
  }
  const k = hostPath(r.affiliate_url);
  const byUrl = existing.find((e) => hostPath(e.affiliateLink) === k || (offers.get(e.id) ?? []).some((o) => hostPath(o.affiliateUrl) === k));
  if (byUrl) return { product: byUrl, reason: "same_store_url", offerExists: true };
  let best: { p: Product; s: number } | null = null;
  for (const p of existing) {
    const s = titleSimilarity(r.title, p.title);
    if (s >= threshold && (!best || s > best.s)) best = { p, s };
  }
  return best ? { product: best.p, reason: "title", offerExists: offerOf(best.p) } : null;
}

/**
 * הצעה מתוצאת חיפוש. מחיר מוצג רק בשקלים: AliExpress (שיש לו סנכרון API) = api_sync;
 * מטבע אחר = "בדוק בחנות", כדי לא להציג דולרים כשקלים או להשוות מטבעות שונים.
 */
export function resultToOffer(r: StoreResult, now = new Date()): Offer {
  const ils = r.currency === "ILS" && r.price !== null;
  const synced = r.store === "aliexpress" && ils;
  return {
    store: r.store,
    externalProductId: r.external_product_id,
    affiliateUrl: r.affiliate_url,
    price: ils ? r.price : null,
    currency: r.currency,
    originalPrice: ils ? r.original_price : null,
    inStock: r.in_stock,
    priceSource: synced ? "api_sync" : ils ? "manual" : "check_on_store",
    lastSyncedAt: synced ? now.toISOString() : null,
    shippingCost: r.shipping_cost ?? null,
    shippingDaysMin: r.shipping_days_min ?? null,
    shippingDaysMax: r.shipping_days_max ?? null,
    shipToCountry: r.ship_to_country ?? "IL",
  };
}

export function resultToDraft(r: StoreResult, opts: { title: string; category: string; subcategory: string; pet: PetId }): ProductDraft {
  const ils = r.currency === "ILS";
  const draft: ProductDraft = {
    aliexpressProductId: r.store === "aliexpress" ? r.external_product_id : null,
    title: opts.title.trim() || r.title,
    originalTitle: r.title,
    description: "",
    price: ils ? r.price : null,
    originalPrice: ils ? r.original_price : null,
    imageUrl: r.image_url,
    affiliateLink: r.affiliate_url,
    rating: null,
    category: opts.category,
    subcategory: opts.subcategory,
    petTypes: [opts.pet],
    colors: [],
    shapes: [],
    materials: [],
    source: r.store,
    sourceLabel: null,
    eanUpcSku: r.ean_upc_sku ?? "",
  };
  // תיוג אוטומטי מהכותרת (אנגלית/עברית). החיה שנבחרה בטופס נשארת, והשאר מתמלא אוטומטית וניתן לעריכה.
  return mergeAutoTags(draft, autoTag(r.title, opts.title));
}

export type PlanAction = { kind: "create"; result: StoreResult } | { kind: "attach"; result: StoreResult; match: Match } | { kind: "skip"; result: StoreResult };

/** תכנית ייבוא לתוצאות שנבחרו. התוצאות באותה קבוצה (אותו ברקוד/כותרת דומה) מתאחדות למוצר חדש אחד. */
export function planMerge(selected: StoreResult[], existing: Product[], offers: Map<string, Offer[]>): PlanAction[] {
  const out: PlanAction[] = [];
  const created: StoreResult[] = [];
  for (const r of selected) {
    const m = matchResult(r, existing, offers);
    if (m) { out.push(m.reason === "external_id" && m.offerExists ? { kind: "skip", result: r } : { kind: "attach", result: r, match: m }); continue; }
    out.push({ kind: "create", result: r });
    created.push(r);
  }
  return out;
}

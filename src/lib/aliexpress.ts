import { supabase } from "@/integrations/supabase/client";
import { mergeColors, type ColorVariant } from "@/lib/colors";
import { inferAttributes } from "@/lib/attributes";
import { interpretSearch } from "@/lib/searchIntent";
import type { Product } from "@/types/product";

export interface AffiliateProduct {
  aliexpressProductId: string;
  title: string;
  price: number | null;
  originalPrice: number | null;
  imageUrl: string;
  affiliateLink: string;
  rating: number | null;
  colorVariants?: ColorVariant[];
  /** הכותרת המקורית (באנגלית) כשהכותרת תורגמה לעברית. */
  originalTitle?: string;
}

export function affiliateProduct(p: AffiliateProduct): Product {
  return {
    ...p, id: `ae-${p.aliexpressProductId}`, originalTitle: p.originalTitle ?? p.title, description: "", category: "", subcategory: "", petTypes: [],
    colors: mergeColors([], p.colorVariants ?? [], p.title), ...inferAttributes(p.title), createdAt: "", source: "aliexpress", sourceLabel: null, isActive: true, colorVariants: p.colorVariants ?? [],
  };
}

export async function invokeAliExpress<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>("fetch-aliexpress-product", { body });
  if (error) {
    const response = (error as { context?: Response }).context;
    if (response) {
      try {
        const payload = await response.json();
        if (payload?.error) throw new Error(String(payload.error));
      } catch (e) {
        if (e instanceof Error && !(e instanceof SyntaxError)) throw e;
      }
    }
    throw new Error("לא ניתן להתחבר ל-AliExpress כרגע. נסו שוב מאוחר יותר");
  }
  if (!data) throw new Error("לא התקבלו נתונים מ-AliExpress");
  return data;
}

export async function searchAliExpress(keywords: string, page = 1, opts: { raw?: boolean } = {}) {
  const intent = opts.raw ? { keywords, accepts: () => true } : interpretSearch(keywords);
  const result = await invokeAliExpress<{ products: AffiliateProduct[]; hasMore: boolean; total: number }>({ action: "query", keywords: intent.keywords, page, lang: "HE" });
  return { ...result, products: result.products.filter((p) => intent.accepts(p.title)).map(affiliateProduct) };
}

export async function getAliExpressProduct(id: string) {
  const result = await invokeAliExpress<{ product: AffiliateProduct }>({ action: "detail", input: id, lang: "HE" });
  return affiliateProduct(result.product);
}

/* ---------------------------- תחזוקת קטלוג (מנהל בלבד) ---------------------------- */

export type EmptyPet = "birds" | "rodents" | "fish";

export interface CleanupSummary {
  checked: number;
  duplicatesRemoved: number;
  unavailableRemoved: number;
  activeUpdated: number;
  reactivated: number;
  colorsFilled: number;
  unverified: number;
  failedChecks: number;
  /** hide = מוצרים לא זמינים הוסתרו (ניתן לשחזר); delete = נמחקו (המיגרציה של is_active עדיין לא רצה) */
  mode: "hide" | "delete";
  partial: boolean;
  remaining: number;
  removalSkipped: string | null;
}

export interface ImportSummary {
  pet: EmptyPet;
  found: number;
  lowQuality: number;
  duplicates: number;
  imported: number;
  bySubcategory: Record<string, number>;
  partial: boolean;
  failedQueries: number;
  nextQuery: number | null;
  totalQueries: number;
}

export async function runCatalogCleanup() {
  const { summary } = await invokeAliExpress<{ summary: CleanupSummary }>({ action: "cleanup" });
  return summary;
}

export interface AttributeSummary {
  processed: number;
  updated: number;
  analyzed: number;
  failed: number;
  withoutImage: number;
  stopped: boolean;
  nextAfter: string | null;
  hasMore: boolean;
}

/** ניתוח באצוות קטנות. כשל עוצר את הלולאה; לא מבצעים ניסיון AI חוזר אוטומטית. */
export async function runAttributeAnalysis(onProgress?: (analyzed: number, processed: number) => void, category?: string) {
  const total = { processed: 0, updated: 0, analyzed: 0, failed: 0, withoutImage: 0 };
  let after: string | null = null;
  for (let call = 0; call < 60; call++) {
    const { summary }: { summary: AttributeSummary } = await invokeAliExpress<{ summary: AttributeSummary }>({ action: "analyze_attributes", after, category, limit: 3 });
    for (const key of Object.keys(total) as Array<keyof typeof total>) total[key] += summary[key];
    onProgress?.(total.analyzed, total.processed);
    if (summary.stopped || !summary.hasMore || !summary.nextAfter) return { ...total, stopped: summary.stopped, complete: !summary.hasMore };
    after = summary.nextAfter;
  }
  return { ...total, stopped: false, complete: false };
}

/** ייבוא חיה אחת. אם הקריאה נעצרה מוקדם בגלל זמן, ממשיכים אוטומטית מהשאילתה הבאה ומאחדים את הסיכום. */
export async function runCategoryImport(pet: EmptyPet, onProgress?: (done: number, total: number) => void) {
  let total = null as ImportSummary | null;
  let from = 0;
  for (let call = 0; call < 12; call++) {
    const { summaries } = await invokeAliExpress<{ summaries: ImportSummary[] }>({ action: "import_empty", pets: [pet], from });
    const s = summaries[0]!;
    const prev: ImportSummary | null = total;
    if (!prev) total = s;
    else {
      const bySubcategory: Record<string, number> = { ...prev.bySubcategory };
      for (const [k, n] of Object.entries(s.bySubcategory)) bySubcategory[k] = (bySubcategory[k] ?? 0) + n;
      total = {
        ...s,
        found: prev.found + s.found,
        lowQuality: prev.lowQuality + s.lowQuality,
        duplicates: prev.duplicates + s.duplicates,
        imported: prev.imported + s.imported,
        failedQueries: prev.failedQueries + s.failedQueries,
        bySubcategory,
      };
    }
    if (s.nextQuery === null || s.nextQuery <= from) break;
    from = s.nextQuery;
    onProgress?.(from, s.totalQueries);
  }
  return total!;
}

export const PREMIUM_TOPIC_OPTIONS = [
  { id: "litter", label: "ארגזי חול אוטומטיים", emoji: "🐱" },
  { id: "feeder", label: "מאכילים חכמים עם מצלמה", emoji: "📷" },
  { id: "grooming", label: "שואבים וערכות טיפוח", emoji: "✂️" },
  { id: "carriers", label: "עגלות ומנשאים", emoji: "🎒" },
  { id: "aquarium", label: "תאורה, פילטרים ומאכילים לאקווריום", emoji: "🐠" },
  { id: "bird-homes", label: "כלובים ומעמדים לתוכים", emoji: "🦜" },
  { id: "gps", label: "קולרי GPS וגדרות אלקטרוניות", emoji: "📍" },
] as const;

export interface PremiumTopicSummary {
  id: string;
  label: string;
  found: number;
  lowQuality: number;
  belowMinPrice: number;
  duplicates: number;
  imported: number;
  bySubcategory: Record<string, number>;
}

export interface PremiumSummary {
  topics: PremiumTopicSummary[];
  minPriceUsd: number;
  partial: boolean;
  failedQueries: number;
  nextQuery: number | null;
  totalQueries: number;
}

/** ייבוא ממוקד של מוצרים יקרים וחכמים. ממשיך אוטומטית בין קריאות כשהשרת נעצר בגלל מגבלת זמן. */
export async function runPremiumImport(topics: string[], minPriceUsd: number, onProgress?: (done: number, total: number) => void) {
  let total: PremiumSummary | null = null;
  let from = 0;
  for (let call = 0; call < 12; call++) {
    const { premium: s } = await invokeAliExpress<{ premium: PremiumSummary }>({ action: "import_premium", topics, minPriceUsd, from });
    if (!total) total = s;
    else {
      const prev: PremiumSummary = total;
      total = {
        ...s,
        failedQueries: prev.failedQueries + s.failedQueries,
        topics: s.topics.map((t) => {
          const p = prev.topics.find((x) => x.id === t.id);
          if (!p) return t;
          const bySubcategory: Record<string, number> = { ...p.bySubcategory };
          for (const [k, n] of Object.entries(t.bySubcategory)) bySubcategory[k] = (bySubcategory[k] ?? 0) + n;
          return {
            ...t,
            found: p.found + t.found,
            lowQuality: p.lowQuality + t.lowQuality,
            belowMinPrice: p.belowMinPrice + t.belowMinPrice,
            duplicates: p.duplicates + t.duplicates,
            imported: p.imported + t.imported,
            bySubcategory,
          };
        }),
      };
    }
    if (s.nextQuery === null || s.nextQuery <= from) break;
    from = s.nextQuery;
    onProgress?.(from, s.totalQueries);
  }
  return total!;
}

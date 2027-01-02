import { supabase as fn } from "@/integrations/supabase/client";
import { CATEGORIES, getCategory } from "@/data/taxonomy";
import { SPECIES_TO_PET, type Enrichment } from "@/lib/enrich";
import { buildFacets } from "@/lib/facets";
import type { ProductDraft } from "@/types/product";
import type { PetId } from "@/data/taxonomy";

export const TAXONOMY = CATEGORIES.map((c) => ({ slug: c.id, subs: c.subcategories.map((s) => s.id) }));

export class EnrichUnavailable extends Error {}

/** מחלץ הודעת שגיאה קריאה מתשובת פונקציית Edge (supabase-js מחביא את גוף ה-4xx/5xx ב-error.context). */
export async function functionErrorMessage(error: unknown, data: unknown, fallback: string): Promise<string> {
  const fromBody = (b: unknown) => (b && typeof b === "object" && typeof (b as { error?: unknown }).error === "string" ? (b as { error: string }).error : null);
  const direct = fromBody(data);
  if (direct) return direct;
  const ctx = (error as { context?: unknown } | null)?.context;
  if (ctx && typeof (ctx as Response).clone === "function") {
    try { const m = fromBody(await (ctx as Response).clone().json()); if (m) return m; } catch { /* not json */ }
    const st = (ctx as Response).status;
    if (st === 401 || st === 403) return "אין הרשאה: התחברו מחדש כמנהל";
    if (st === 404) return "הפונקציה לא פרוסה בשרת";
  }
  const msg = (error as { message?: string } | null)?.message;
  return msg ? `${fallback}: ${msg}` : fallback;
}

/** קורא ל-enrich-product (Gemini). זורק EnrichUnavailable עם הסיבה המדויקת (מפתח, מודל, מכסה, הרשאה). */
export async function enrichProduct(input: { title: string; description?: string; store?: string }): Promise<Enrichment> {
  const { data, error } = await fn.functions.invoke<Enrichment & { error?: string }>("enrich-product", { body: { ...input, taxonomy: TAXONOMY } });
  if (error || !data || (data as { error?: string }).error) throw new EnrichUnavailable(await functionErrorMessage(error, data, "העשרה לא זמינה"));
  return data;
}

/**
 * מחיל העשרה על טיוטה. כותרת גולמית נשמרת ב-originalTitle. קטגוריה מה-AI מתקבלת רק אם קיימת בטקסונומיה (כבר אומת בשרת).
 * תגיות שסומנו ידנית (tagsManual) לא נדרסות. מפרט/FAQ/יתרונות נכתבים רק כשיש תוכן.
 */
export function applyEnrichment(d: ProductDraft, e: Enrichment, rawTitle?: string): ProductDraft {
  const cat = getCategory(e.category_slug);
  const sub = cat?.subcategories.find((s) => s.id === e.sub_category_slug);
  const species = e.facets.species.map((s) => SPECIES_TO_PET[s]).filter(Boolean) as PetId[];
  const out: ProductDraft = {
    ...d,
    title: e.title_he || d.title,
    originalTitle: d.originalTitle ?? rawTitle ?? d.title,
    ...(cat && sub ? { category: cat.id, subcategory: sub.id } : {}),
    ...(!d.tagsManual && species.length ? { petTypes: [...new Set([...d.petTypes, ...species])] } : {}),
    ...(!d.tagsManual && !d.petSize && e.facets.size ? { petSize: e.facets.size } : {}),
    specs: e.specs.length ? e.specs : d.specs ?? [],
    faq: e.faq.length ? e.faq : d.faq ?? [],
    pros: e.pros.length ? e.pros : d.pros ?? [],
    cons: e.cons.length ? e.cons : d.cons ?? [],
    summaryHe: d.summaryHe || e.summary_he,
    description: d.description?.trim() ? d.description : e.description_he || d.description,
    enrichedAt: new Date().toISOString(),
    ...(e.import_alert ? { importAlert: e.import_alert } : {}),
  };
  out.facets = buildFacets({ ...out, facets: { features: e.facets.features, suggested_category: e.suggested_category } });
  return out;
}

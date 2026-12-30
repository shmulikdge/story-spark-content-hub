import { supabase as fn } from "@/integrations/supabase/client";
import { CATEGORIES, getCategory } from "@/data/taxonomy";
import { SPECIES_TO_PET, type Enrichment } from "@/lib/enrich";
import { buildFacets } from "@/lib/facets";
import type { ProductDraft } from "@/types/product";
import type { PetId } from "@/data/taxonomy";

export const TAXONOMY = CATEGORIES.map((c) => ({ slug: c.id, subs: c.subcategories.map((s) => s.id) }));

export class EnrichUnavailable extends Error {}

/** קורא ל-enrich-product (Gemini). זורק EnrichUnavailable כשאין מפתח/מכסה, כדי שהייבוא ימשיך בלי העשרה. */
export async function enrichProduct(input: { title: string; description?: string; store?: string }): Promise<Enrichment> {
  const { data, error } = await fn.functions.invoke<Enrichment & { error?: string }>("enrich-product", { body: { ...input, taxonomy: TAXONOMY } });
  if (error || !data || (data as { error?: string }).error) throw new EnrichUnavailable((data as { error?: string } | null)?.error ?? "העשרה לא זמינה");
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
  };
  out.facets = buildFacets({ ...out, facets: { features: e.facets.features, suggested_category: e.suggested_category } });
  return out;
}

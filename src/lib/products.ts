import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { PetId } from "@/data/taxonomy";
import { colorFromName, mergeColors, type ColorVariant } from "@/lib/colors";
import { inferAttributes, mergeAttributeIds } from "@/lib/attributes";
import type { Product, ProductDraft, ProductVariant } from "@/types/product";
import { buildFacets, type Facets } from "@/lib/facets";
import { assertNoExactDuplicate } from "@/lib/dedupeApi";
import { buildImportAlert } from "@/lib/importAlert";

const PAGE_SIZE = 1000; // המגבלה של Supabase לבקשה אחת

function parseVariants(value: unknown): ColorVariant[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((v) => {
    if (!v || typeof v !== "object") return [];
    const { label, imageUrl, color } = v as Record<string, unknown>;
    if (typeof label !== "string") return [];
    const id = typeof color === "string" ? (color as ColorVariant["color"]) : colorFromName(label);
    return id ? [{ color: id, label, ...(typeof imageUrl === "string" && imageUrl.startsWith("https://") ? { imageUrl } : {}) }] : [];
  });
}

function fromRow(row: Tables<"products"> & { is_active?: boolean; color_variants?: unknown; source?: string; source_label?: string | null; best_for?: string | null; pros?: string[] | null; cons?: string[] | null; summary_he?: string | null; seo_title?: string | null; seo_description?: string | null; ean_upc_sku?: string | null; pet_size?: string | null; use_cases?: string[] | null; not_for?: string | null; tags_manual?: boolean | null; specs_json?: unknown; faq_json?: unknown; pros_cons_json?: unknown; variants_json?: unknown; facets?: unknown; enriched_at?: string | null; gallery_images?: string[] | null; extra_details?: unknown; brand?: string | null; model?: string | null; shipping_cost_ils?: number | null; shipping_estimate_days_min?: number | null; shipping_estimate_days_max?: number | null; shipping_note?: string | null; import_alert?: string | null; last_synced_at?: string | null }): Product {
  const pc = (row.pros_cons_json ?? {}) as { pros?: string[]; cons?: string[] };
  const variants = parseVariants(row.color_variants);
  const inferred = inferAttributes(row.original_title, row.title, row.description);
  return {
    id: row.id,
    aliexpressProductId: row.aliexpress_product_id,
    title: row.title,
    description: row.description ?? "",
    price: row.price === null ? null : Number(row.price),
    originalPrice: row.original_price === null ? null : Number(row.original_price),
    imageUrl: row.image_url ?? "",
    affiliateLink: row.affiliate_link,
    rating: row.rating === null ? null : Number(row.rating),
    category: row.category,
    subcategory: row.subcategory,
    petTypes: (row.pet_types ?? []) as PetId[],
    colors: mergeColors(row.colors ?? [], variants, row.original_title, row.title, row.description),
    shapes: mergeAttributeIds(row.shapes, inferred.shapes),
    materials: mergeAttributeIds(row.materials, inferred.materials),
    originalTitle: row.original_title,
    source: row.source ?? "aliexpress",
    sourceLabel: row.source_label ?? null,
    createdAt: row.created_at,
    // לפני שהמיגרציה רצה העמודות לא קיימות, ולכן ברירות מחדל
    isActive: row.is_active ?? true,
    colorVariants: variants,
    bestFor: row.best_for ?? "",
    pros: row.pros?.length ? row.pros : pc.pros ?? [],
    cons: row.cons?.length ? row.cons : pc.cons ?? [],
    summaryHe: row.summary_he ?? "",
    seoTitle: row.seo_title ?? "",
    seoDescription: row.seo_description ?? "",
    eanUpcSku: row.ean_upc_sku ?? "",
    petSize: (row.pet_size as Product["petSize"]) ?? null,
    useCases: row.use_cases ?? [],
    notFor: row.not_for ?? "",
    tagsManual: row.tags_manual ?? false,
    specs: Array.isArray(row.specs_json) ? (row.specs_json as { label: string; value: string }[]) : [],
    faq: Array.isArray(row.faq_json) ? (row.faq_json as { q: string; a: string }[]) : [],
    variants: Array.isArray(row.variants_json) && row.variants_json.length ? (row.variants_json as ProductVariant[]) : null,
    facets: row.facets && typeof row.facets === "object" && Object.keys(row.facets as object).length ? (row.facets as unknown as Facets) : null,
    enrichedAt: row.enriched_at ?? null,
    galleryImages: (row.gallery_images ?? []).filter((u) => /^https:\/\//i.test(u)),
    extraDetails: row.extra_details && typeof row.extra_details === "object" && Object.keys(row.extra_details as object).length ? (row.extra_details as Product["extraDetails"]) : null,
    brand: row.brand ?? null,
    model: row.model ?? null,
    shippingCostIls: row.shipping_cost_ils == null ? null : Number(row.shipping_cost_ils),
    shippingDaysMin: row.shipping_estimate_days_min ?? null,
    shippingDaysMax: row.shipping_estimate_days_max ?? null,
    shippingNote: row.shipping_note ?? null,
    importAlert: row.import_alert ?? null,
    lastSyncedAt: row.last_synced_at ?? null,
  };
}

export async function fetchProducts(): Promise<Product[]> {
  const all: Product[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw error;
    all.push(...data.map(fromRow));
    if (data.length < PAGE_SIZE) return all;
  }
}

export async function saveProduct(draft: ProductDraft): Promise<string> {
  // חסימת כפילות מדויקת לפני כתיבה (מזהה חנות, קישור קנוני או כותרת מנורמלת)
  await assertNoExactDuplicate({ id: draft.id, title: draft.title, source: draft.source || "aliexpress", aliexpressProductId: draft.aliexpressProductId, affiliateLink: draft.affiliateLink });
  const importAlert = buildImportAlert(draft.title, draft.originalTitle, draft.description);
  const row = {
    // התראת יבוא תמיד מחושבת מחדש מהטקסט (דטרמיניסטי), כך שהיא לא נשארת אחרי עריכת כותרת
    import_alert: importAlert,
    aliexpress_product_id: draft.aliexpressProductId || null,
    title: draft.title.trim(),
    description: draft.description.trim() || null,
    price: draft.price,
    original_price: draft.originalPrice,
    image_url: draft.imageUrl.trim() || null,
    affiliate_link: draft.affiliateLink.trim(),
    rating: draft.rating,
    category: draft.category,
    subcategory: draft.subcategory,
    pet_types: draft.petTypes,
    colors: draft.colors,
    shapes: draft.shapes,
    materials: draft.materials,
    original_title: draft.originalTitle,
    // לפני שהמיגרציה רצה העמודות לא קיימות. מוצרי AliExpress (ברירת המחדל) נשמרים בלעדיהן.
    ...(draft.source !== "aliexpress" || draft.sourceLabel
      ? { source: draft.source || "aliexpress", source_label: draft.sourceLabel?.trim() || null }
      : {}),
    // עמודות העריכה נשלחות רק כשמולאו, כדי שהשמירה תעבוד גם לפני שהמיגרציה רצה
    ...(draft.bestFor?.trim() ? { best_for: draft.bestFor.trim() } : {}),
    ...(draft.pros?.length ? { pros: draft.pros } : {}),
    ...(draft.cons?.length ? { cons: draft.cons } : {}),
    ...(draft.summaryHe?.trim() ? { summary_he: draft.summaryHe.trim() } : {}),
    ...(draft.eanUpcSku?.trim() ? { ean_upc_sku: draft.eanUpcSku.trim() } : {}),
    ...(draft.petSize ? { pet_size: draft.petSize } : {}),
    ...(draft.useCases?.length ? { use_cases: draft.useCases } : {}),
    ...(draft.notFor?.trim() ? { not_for: draft.notFor.trim() } : {}),
    ...(draft.tagsManual !== undefined ? { tags_manual: draft.tagsManual } : {}),
    specs_json: draft.specs ?? [],
    faq_json: draft.faq ?? [],
    pros_cons_json: { pros: draft.pros ?? [], cons: draft.cons ?? [] },
    variants_json: draft.variants?.length ? draft.variants : null,
    facets: buildFacets(draft),
    ...(draft.enrichedAt ? { enriched_at: draft.enrichedAt } : {}),
    ...(draft.seoTitle?.trim() ? { seo_title: draft.seoTitle.trim() } : {}),
    ...(draft.seoDescription?.trim() ? { seo_description: draft.seoDescription.trim() } : {}),
  };
  // שדות המקור עדיין לא בטיפוסים שנוצרו אוטומטית, לכן הטיפוס רופף כאן
  const payload = row as typeof row & Record<string, never>;
  const query = draft.id
    ? supabase.from("products").update(payload).eq("id", draft.id)
    : supabase.from("products").insert(payload);
  // select() כדי לגלות מצב שבו ה-RLS חסם את העדכון בלי להחזיר שגיאה
  const { data, error } = await query.select("id");
  if (error) {
    if (error.code === "23505") throw new Error("מוצר עם מזהה AliExpress זה כבר קיים בקטלוג");
    throw new Error(error.message);
  }
  if (!data.length) throw new Error("השמירה נחסמה. ודאו שאתם מחוברים כמנהל");
  return (data[0] as { id: string }).id;
}

export async function deleteProduct(id: string): Promise<void> {
  const { data, error } = await supabase.from("products").delete().eq("id", id).select("id");
  if (error) throw new Error(error.message);
  if (!data.length) throw new Error("המחיקה נחסמה. ודאו שאתם מחוברים כמנהל");
}

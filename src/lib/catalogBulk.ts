import { supabase } from "@/lib/supabase";
import { saveProduct } from "@/lib/products";
import { saveOffers } from "@/lib/offersApi";
import { csvNum, csvBool, rowToOffer, type ImportPlanItem } from "@/lib/catalogIo";
import type { StoreAffiliateSettings } from "@/lib/offers";
import { autoTag, mergeAutoTags } from "@/lib/autoTagger";
import type { PetId } from "@/data/taxonomy";
import type { Product, ProductDraft } from "@/types/product";

const chunk = <T,>(a: T[], n = 100) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

async function updateIn(ids: string[], patch: Record<string, unknown>) {
  for (const part of chunk(ids)) {
    const { data, error } = await supabase.from("products").update(patch).in("id", part).select("id");
    if (error) throw new Error(error.message);
    if (data.length !== part.length) throw new Error("חלק מהעדכונים נחסמו. ודאו שאתם מחוברים כמנהל");
  }
}

/** פרסום / הסתרה (טיוטה). הסתרה = is_active=false, והמוצר לא מוצג לגולשים. */
export const bulkSetActive = (ids: string[], active: boolean) => updateIn(ids, { is_active: active });
export const bulkSetCategory = (ids: string[], category: string, subcategory: string) => updateIn(ids, { category, subcategory });

export async function bulkDelete(ids: string[]) {
  for (const part of chunk(ids)) {
    const { error } = await supabase.from("products").delete().in("id", part);
    if (error) throw new Error(error.message);
  }
}

const split = (v: string, sep: string) => v.split(sep).map((x) => x.trim()).filter(Boolean);

/** מיישם פריט תכנית ייבוא: יצירה, או עדכון של שדות שמולאו בלבד. מחזיר "created" | "updated". */
export async function applyImportItem(item: ImportPlanItem, stores: StoreAffiliateSettings[]): Promise<"created" | "updated"> {
  const r = item.rows[0];
  const ex: Product | null = item.existing;
  const pick = (v: string, d: string) => (v ? v : d);
  const draft: ProductDraft = {
    id: ex?.id,
    aliexpressProductId: ex?.aliexpressProductId ?? (r.store === "aliexpress" && r.external_product_id ? r.external_product_id : null),
    title: pick(r.title, ex?.title ?? ""),
    description: pick(r.description, ex?.description ?? ""),
    price: ex ? ex.price : csvNum(r.price),
    originalPrice: ex ? ex.originalPrice : csvNum(r.original_price),
    imageUrl: pick(r.image_url, ex?.imageUrl ?? ""),
    affiliateLink: ex?.affiliateLink || r.affiliate_url,
    rating: ex?.rating ?? null,
    category: pick(r.category, ex?.category ?? "beds"),
    subcategory: pick(r.subcategory, ex?.subcategory ?? (r.category ? "" : "beds")),
    petTypes: (r.pet_types ? split(r.pet_types, ";") : ex?.petTypes ?? ["dogs"]) as PetId[],
    colors: ex?.colors ?? [],
    shapes: ex?.shapes ?? [],
    materials: ex?.materials ?? [],
    originalTitle: ex?.originalTitle ?? null,
    source: ex?.source ?? (r.store || "aliexpress"),
    sourceLabel: ex?.sourceLabel ?? null,
    bestFor: pick(r.best_for, ex?.bestFor ?? ""),
    pros: r.pros ? split(r.pros, "|") : ex?.pros ?? [],
    cons: r.cons ? split(r.cons, "|") : ex?.cons ?? [],
    summaryHe: pick(r.summary_he, ex?.summaryHe ?? ""),
    seoTitle: ex?.seoTitle ?? "",
    seoDescription: ex?.seoDescription ?? "",
    eanUpcSku: ex?.eanUpcSku || r.ean_upc_sku,
    petSize: ex?.petSize ?? null,
    useCases: ex?.useCases ?? [],
    notFor: ex?.notFor ?? "",
    tagsManual: ex?.tagsManual ?? false,
  };
  // תיוג אוטומטי (לא דורס עריכה ידנית). חיה מפורשת בקובץ גוברת על ניחוש מהכותרת
  const tagged = mergeAutoTags({ ...draft, petTypes: r.pet_types || ex?.petTypes?.length ? draft.petTypes : [] }, autoTag(draft.title, draft.description, draft.originalTitle));
  Object.assign(draft, { ...tagged, petTypes: tagged.petTypes?.length ? tagged.petTypes : draft.petTypes });
  // קטגוריה בלי תת-קטגוריה: לוקחים את הראשונה של הקטגוריה
  if (!draft.subcategory) {
    const { CATEGORIES } = await import("@/data/taxonomy");
    draft.subcategory = CATEGORIES.find((c) => c.id === draft.category)?.subcategories[0]?.id ?? "";
  }
  const id = await saveProduct(draft);
  const offers = item.rows.map(rowToOffer).filter((o): o is NonNullable<typeof o> => !!o);
  if (offers.length) await saveOffers(ex?.id ?? id, offers, stores, false);
  if (r.is_active !== "" && csvBool(r.is_active) !== (ex?.isActive ?? true)) await bulkSetActive([ex?.id ?? id], csvBool(r.is_active));
  return ex ? "updated" : "created";
}

import { supabase } from "@/integrations/supabase/client";
import { findExactDuplicate, type DedupeRow, type DuplicateReason } from "@/lib/dedupe";

export interface CatalogRow extends DedupeRow {
  originalTitle: string | null;
  category: string;
  subcategory: string;
  price: number | null;
  rating: number | null;
  imageUrl: string;
  createdAt: string;
  orders: number | null;
  offerCount: number;
  galleryCount: number;
  isActive: boolean;
}

type ProductRow = { id: string; title: string; original_title: string | null; source: string | null; aliexpress_product_id: string | null; affiliate_link: string; is_active: boolean | null; merged_into_product_id: string | null; category: string; subcategory: string; price: number | null; rating: number | null; image_url: string | null; created_at: string; extra_details: { orders?: number | null } | null; gallery_images: string[] | null };
type OfferRow = { product_id: string; store: string; external_product_id: string | null; affiliate_url: string };

/** כל המוצרים (בלי אלה שמוזגו) עם מזהי חנות וקישורים מההצעות, לבדיקות כפילות. */
export async function fetchCatalogRows(): Promise<CatalogRow[]> {
  const sb = supabase as unknown as { from: (t: string) => { select: (c: string) => Promise<{ data: unknown[] | null; error: { message: string } | null }> } };
  const [p, o] = await Promise.all([
    sb.from("products").select("id,title,original_title,source,aliexpress_product_id,affiliate_link,is_active,merged_into_product_id,category,subcategory,price,rating,image_url,created_at,extra_details,gallery_images"),
    sb.from("product_offers").select("product_id,store,external_product_id,affiliate_url"),
  ]);
  if (p.error) throw new Error(p.error.message);
  if (o.error) throw new Error(o.error.message);
  const offers = new Map<string, OfferRow[]>();
  for (const r of (o.data ?? []) as OfferRow[]) offers.set(r.product_id, [...(offers.get(r.product_id) ?? []), r]);
  return ((p.data ?? []) as ProductRow[]).filter((r) => !r.merged_into_product_id).map((r) => {
    const os = offers.get(r.id) ?? [];
    const source = r.source ?? "aliexpress";
    return {
      id: r.id, title: r.title, source, isActive: r.is_active ?? true,
      externalIds: [...(r.aliexpress_product_id ? [{ store: source === "aliexpress" ? "aliexpress" : source, id: r.aliexpress_product_id }] : []), ...os.filter((x) => x.external_product_id).map((x) => ({ store: x.store, id: x.external_product_id! }))],
      urls: [r.affiliate_link, ...os.map((x) => x.affiliate_url)].filter(Boolean),
      originalTitle: r.original_title, category: r.category, subcategory: r.subcategory,
      price: r.price === null ? null : Number(r.price), rating: r.rating === null ? null : Number(r.rating),
      imageUrl: r.image_url ?? "", createdAt: r.created_at, orders: r.extra_details?.orders ?? null,
      offerCount: os.length, galleryCount: r.gallery_images?.length ?? 0,
    };
  });
}

export const DUPLICATE_MESSAGE: Record<DuplicateReason, string> = {
  external_id: "מוצר עם אותו מזהה חנות כבר קיים בקטלוג",
  url: "מוצר עם אותו קישור (אחרי ניקוי פרמטרי מעקב) כבר קיים בקטלוג",
  title: "מוצר עם אותה כותרת כבר קיים בקטלוג",
};

export class DuplicateProductError extends Error {
  constructor(public reason: DuplicateReason, public existingId: string, public existingTitle: string) {
    super(`${DUPLICATE_MESSAGE[reason]}: "${existingTitle}". הוסיפו את החנות כהצעה למוצר הקיים במקום ליצור חדש.`);
  }
}

/** חוסם שמירה/ייבוא של מוצר שזהה בדיוק (מזהה חנות, קישור קנוני או כותרת מנורמלת) למוצר קיים. */
export async function assertNoExactDuplicate(c: { id?: string; title: string; source: string; aliexpressProductId?: string | null; affiliateLink: string; originalTitle?: string | null }, rows?: CatalogRow[]): Promise<void> {
  const existing = rows ?? (await fetchCatalogRows());
  const hit = findExactDuplicate(
    { id: c.id ?? "", title: c.title, externalIds: c.aliexpressProductId ? [{ store: c.source || "aliexpress", id: c.aliexpressProductId }] : [], urls: [c.affiliateLink] },
    existing,
  );
  if (hit) throw new DuplicateProductError(hit.reason, hit.row.id, hit.row.title);
}

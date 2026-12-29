import { supabase } from "@/lib/supabase";
import { applyAffiliateTag, type Offer, type PriceSource, type StoreAffiliateSettings } from "@/lib/offers";

type Row = Record<string, unknown>;

export function offerFromRow(r: Row): Offer {
  const source = r["price_source"];
  return {
    id: r["id"] as string,
    productId: r["product_id"] as string,
    store: r["store"] as string,
    externalProductId: (r["external_product_id"] as string | null) ?? null,
    affiliateUrl: r["affiliate_url"] as string,
    price: r["price"] == null ? null : Number(r["price"]),
    currency: (r["currency"] as string) || "ILS",
    originalPrice: r["original_price"] == null ? null : Number(r["original_price"]),
    inStock: r["in_stock"] !== false,
    priceSource: (source === "api_sync" || source === "manual" ? source : "check_on_store") as PriceSource,
    lastSyncedAt: (r["last_synced_at"] as string | null) ?? null,
    shippingCost: r["shipping_cost"] == null ? null : Number(r["shipping_cost"]),
    shippingDaysMin: r["shipping_days_min"] == null ? null : Number(r["shipping_days_min"]),
    shippingDaysMax: r["shipping_days_max"] == null ? null : Number(r["shipping_days_max"]),
    shipToCountry: (r["ship_to_country"] as string | null) ?? "IL",
  };
}

/** הצעות של מוצר אחד. אם הטבלה עדיין לא קיימת (לפני המיגרציה) מחזירים רשימה ריקה. */
export async function fetchOffers(productId: string): Promise<Offer[]> {
  const { data, error } = await supabase.from("product_offers").select("*").eq("product_id", productId);
  if (error) return [];
  return (data ?? []).map(offerFromRow);
}

/**
 * שומר את כל ההצעות של מוצר: upsert לפי (product_id, store) ומחיקת חנויות שהוסרו.
 * מצרף פרמטר שותפים של החנות לקישור רק אם הוא חסר (ראו applyAffiliateTag).
 */
export async function saveOffers(productId: string, offers: Offer[], stores: StoreAffiliateSettings[], prune = true): Promise<void> {
  const seen = new Set<string>();
  const rows = offers.map((o) => {
    if (seen.has(o.store)) throw new Error("אי אפשר להגדיר שתי הצעות לאותה חנות");
    seen.add(o.store);
    if (!/^https:\/\//i.test(o.affiliateUrl.trim())) throw new Error("קישור הצעה חייב להתחיל ב-https://");
    const store = stores.find((s) => s.slug === o.store);
    const stamped = o.priceSource === "api_sync" ? (o.lastSyncedAt ?? new Date().toISOString()) : o.lastSyncedAt;
    return {
      product_id: productId,
      store: o.store,
      external_product_id: o.externalProductId || null,
      affiliate_url: applyAffiliateTag(o.affiliateUrl.trim(), store),
      price: o.priceSource === "check_on_store" ? null : o.price,
      currency: o.currency || "ILS",
      original_price: o.originalPrice,
      in_stock: o.inStock,
      price_source: o.priceSource,
      last_synced_at: stamped,
      shipping_cost: o.shippingCost ?? null,
      shipping_days_min: o.shippingDaysMin ?? null,
      shipping_days_max: o.shippingDaysMax ?? null,
      ship_to_country: o.shipToCountry || "IL",
    };
  });
  if (rows.length) {
    const { error } = await supabase.from("product_offers").upsert(rows, { onConflict: "product_id,store" });
    if (error) throw new Error(error.message);
  }
  if (!prune) return;
  const del = supabase.from("product_offers").delete().eq("product_id", productId);
  const { error: delErr } = rows.length ? await del.not("store", "in", `(${rows.map((r) => `"${r.store}"`).join(",")})`) : await del;
  if (delErr) throw new Error(delErr.message);
}

/** כל ההצעות במערכת (לייצוא ולכלי ניהול). מחלק לעמודים של 1000. */
export async function fetchAllOffers(): Promise<Offer[]> {
  const all: Offer[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("product_offers").select("*").order("id").range(from, from + 999);
    if (error) return all;
    all.push(...(data ?? []).map(offerFromRow));
    if ((data ?? []).length < 1000) return all;
  }
}

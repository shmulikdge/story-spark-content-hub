import type { Product } from "@/types/product";

export interface ClickRow { source_slug: string; product_id: string | null; product_name: string | null }

export function clicksByStore(rows: ClickRow[]): { store: string; clicks: number }[] {
  const m = new Map<string, number>();
  for (const r of rows) m.set(r.source_slug, (m.get(r.source_slug) ?? 0) + 1);
  return [...m].map(([store, clicks]) => ({ store, clicks })).sort((a, b) => b.clicks - a.clicks);
}

export function topProducts(rows: ClickRow[], limit = 5): { id: string; name: string; clicks: number }[] {
  const m = new Map<string, { name: string; clicks: number }>();
  for (const r of rows) {
    if (!r.product_id) continue;
    const cur = m.get(r.product_id) ?? { name: r.product_name ?? r.product_id, clicks: 0 };
    cur.clicks++;
    m.set(r.product_id, cur);
  }
  return [...m].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.clicks - a.clicks).slice(0, limit);
}

export interface Gaps { noImage: Product[]; noOffers: Product[]; noSeo: Product[] }

/** מוצרים פעילים עם פערים: בלי תמונה, בלי הצעות (ובלי קישור ראשי), או בלי שדות SEO ותוכן עריכה. */
export function productGaps(products: Product[], offerProductIds: Set<string>): Gaps {
  const active = products.filter((p) => p.isActive);
  return {
    noImage: active.filter((p) => !p.imageUrl),
    noOffers: active.filter((p) => !offerProductIds.has(p.id)),
    noSeo: active.filter((p) => !p.seoTitle?.trim() && !p.seoDescription?.trim() && !p.summaryHe?.trim()),
  };
}

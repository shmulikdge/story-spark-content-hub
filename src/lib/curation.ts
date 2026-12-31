import { filterProducts, type ShopSearch } from "@/lib/catalog";
import type { Product } from "@/types/product";

/** ציון פופולריות/איכות מנתוני החנות בלבד: דירוג (0-5) והזמנות (אם יש). בלי נתונים: 0. */
export function popularityScore(p: Product): number {
  const orders = Number((p.extraDetails as { orders?: unknown } | null | undefined)?.orders ?? 0);
  return (p.rating ?? 0) * 20 + Math.log10(1 + (Number.isFinite(orders) ? orders : 0)) * 10;
}

export const byPopularity = (a: Product, b: Product) => popularityScore(b) - popularityScore(a) || b.createdAt.localeCompare(a.createdAt);

export interface Slot extends ShopSearch {
  /** מילים שמספיקה אחת מהן בכותרת/תיאור (כדי לצמצם בלי לדרוש את כולן). */
  anyWords?: string[];
}

const matchesAny = (p: Product, words?: string[]) => {
  if (!words?.length) return true;
  const hay = `${p.title} ${p.originalTitle ?? ""} ${p.description}`.toLowerCase();
  return words.some((w) => hay.includes(w.toLowerCase()));
};

/** מוצרים פעילים שמתאימים למסנן, מהפופולרי לפחות. מחוץ למלאי (אם סופק) לא נכללים. */
export function select(products: Product[], slot: Slot, outOfStock?: ReadonlySet<string>): Product[] {
  const { anyWords, ...search } = slot;
  return filterProducts(products.filter((p) => p.isActive), search, outOfStock ? { outOfStock } : {})
    .filter((p) => matchesAny(p, anyWords))
    .filter((p) => !outOfStock?.has(p.id))
    .sort(byPopularity);
}

/** בוחר מוצר אחד לכל משבצת, בלי חזרות. משבצת בלי התאמה מדולגת. */
export function pickForSlots(products: Product[], slots: Slot[], outOfStock?: ReadonlySet<string>): Product[] {
  const used = new Set<string>();
  const out: Product[] = [];
  for (const slot of slots) {
    const hit = select(products, slot, outOfStock).find((p) => !used.has(p.id));
    if (hit) { used.add(hit.id); out.push(hit); }
  }
  return out;
}

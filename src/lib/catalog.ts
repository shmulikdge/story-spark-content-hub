import { COLORS, PETS, categoriesForPet, getCategory, getSubcategory, type PetId } from "@/data/taxonomy";
import { getMaterial, getShape } from "@/lib/attributes";
import { isValidSourceSlug } from "@/lib/sources";
import type { Product } from "@/types/product";

export const SIZES = [
  { id: "small", label: "קטן" },
  { id: "medium", label: "בינוני" },
  { id: "large", label: "גדול" },
] as const;

/** צורך / בעיה: תואם ל-use_cases שה-auto-tagger מפיק. */
export const NEEDS = [
  { id: "no_pull", label: "מניעת משיכה" },
  { id: "anxiety", label: "חרדה והרגעה" },
  { id: "hygiene", label: "היגיינה וטיפוח" },
  { id: "travel", label: "נסיעות" },
  { id: "training", label: "אילוף" },
  { id: "interactive", label: "משחק אינטראקטיבי" },
  { id: "feeding", label: "האכלה ושתייה" },
  { id: "comfort", label: "נוחות ומנוחה" },
] as const;

export type SortKey = "newest" | "price-asc" | "price-desc" | "rating";

/** מצב הסינון נשמר בכתובת העמוד, כך שאפשר לשתף קישור ולחזור אחורה. */
export interface ShopSearch {
  pet?: PetId;
  category?: string;
  sub?: string;
  q?: string;
  min?: number;
  max?: number;
  color?: string;
  shape?: string;
  material?: string;
  sale?: boolean;
  size?: string;
  need?: string;
  /** תכונה מ-facets.features (gps, waterproof...). */
  feature?: string;
  /** רק מוצרים שיש להם הצעה במלאי. */
  instock?: boolean;
  /** slug של החנות/מקור (aliexpress, shein...). */
  source?: string;
  sort?: SortKey;
}

const SORTS: SortKey[] = ["newest", "price-asc", "price-desc", "rating"];

export function parseShopSearch(raw: Record<string, unknown>): ShopSearch {
  const text = (v: unknown) =>
    (typeof v === "string" || typeof v === "number") && `${v}`.trim() ? `${v}` : undefined;
  const num = (v: unknown) => {
    const n = Number(text(v));
    return text(v) !== undefined && Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const pet = PETS.find((p) => p.id === raw["pet"])?.id;
  const category = getCategory(text(raw["category"]))?.id;
  return {
    pet,
    category,
    sub: getSubcategory(category, text(raw["sub"]))?.id,
    q: text(raw["q"]),
    min: num(raw["min"]),
    max: num(raw["max"]),
    color: COLORS.find((c) => c.id === raw["color"])?.id,
    shape: getShape(text(raw["shape"]))?.id,
    material: getMaterial(text(raw["material"]))?.id,
    source: (() => { const v = text(raw["source"])?.toLowerCase(); return v && isValidSourceSlug(v) ? v : undefined; })(),
    size: SIZES.find((s) => s.id === raw["size"])?.id,
    need: NEEDS.find((n) => n.id === raw["need"])?.id,
    feature: (() => { const v = text(raw["feature"])?.toLowerCase(); return v && /^[a-z0-9_-]{1,24}$/.test(v) ? v : undefined; })(),
    instock: raw["instock"] === true || raw["instock"] === "true" ? true : undefined,
    sale: raw["sale"] === true || raw["sale"] === "true" ? true : undefined,
    sort: SORTS.find((s) => s === raw["sort"]),
  };
}

export const forPet = (products: Product[], pet?: PetId) =>
  pet ? products.filter((p) => p.petTypes.includes(pet)) : products;

/** רק קטגוריות שיש בהן מוצרים, עם ספירה, כדי שלא יהיו עמודים ריקים. */
export function categoryTree(products: Product[], pet?: PetId) {
  const scoped = forPet(products, pet);
  return categoriesForPet(pet)
    .map((category) => {
      const inCategory = scoped.filter((p) => p.category === category.id);
      return {
        ...category,
        count: inCategory.length,
        subcategories: category.subcategories
          .map((s) => ({ ...s, count: inCategory.filter((p) => p.subcategory === s.id).length }))
          .filter((s) => s.count > 0),
      };
    })
    .filter((c) => c.count > 0);
}

/** מזהי מוצרים שכל הצעותיהם אזלו. מוצר בלי הצעות נחשב זמין (ההצעה הראשית היא הקישור שלו). */
export type StockContext = { outOfStock?: ReadonlySet<string> };

export const productFeatures = (p: Product): string[] => p.facets?.features ?? [];

export function filterProducts(products: Product[], s: ShopSearch, ctx: StockContext = {}): Product[] {
  const words = (s.q ?? "").toLowerCase().split(/\s+/).filter(Boolean);
  const result = forPet(products, s.pet).filter((p) => {
    if (s.source && p.source !== s.source) return false;
    if (s.category && p.category !== s.category) return false;
    if (s.sub && p.subcategory !== s.sub) return false;
    if (s.color && !p.colors.includes(s.color)) return false;
    if (s.shape && !p.shapes.includes(s.shape)) return false;
    if (s.material && !p.materials.includes(s.material)) return false;
    if (s.size && p.petSize !== s.size && p.petSize !== "all") return false;
    if (s.feature && !productFeatures(p).includes(s.feature)) return false;
    if (s.instock && ctx.outOfStock?.has(p.id)) return false;
    if (s.need && !(p.useCases ?? []).includes(s.need)) return false;
    if (s.sale && !(p.originalPrice !== null && p.price !== null && p.originalPrice > p.price)) return false;
    if (s.min !== undefined && (p.price === null || p.price < s.min)) return false;
    if (s.max !== undefined && (p.price === null || p.price > s.max)) return false;
    if (words.length) {
      const haystack = `${p.title} ${p.description} ${p.originalTitle ?? ""}`.toLowerCase();
      if (!words.every((w) => haystack.includes(w))) return false;
    }
    return true;
  });

  // מוצרים בלי מחיר או דירוג תמיד בסוף
  const by = (value: (p: Product) => number | null, direction: 1 | -1) => (a: Product, b: Product) => {
    const x = value(a);
    const y = value(b);
    if (x === null) return y === null ? 0 : 1;
    if (y === null) return -1;
    return (x - y) * direction;
  };
  if (s.sort === "price-asc") result.sort(by((p) => p.price, 1));
  if (s.sort === "price-desc") result.sort(by((p) => p.price, -1));
  if (s.sort === "rating") result.sort(by((p) => p.rating, -1));
  return result; // ברירת המחדל: הסדר מה-DB (חדשים קודם)
}

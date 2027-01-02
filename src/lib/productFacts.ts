import { getCategory, getPet, getSubcategory, COLORS } from "@/data/taxonomy";
import { getMaterial, getShape } from "@/lib/attributes";
import { SIZES } from "@/lib/catalog";
import { featureLabel } from "@/lib/facets";
import { sourceLabel } from "@/lib/sources";
import { imageKey } from "@/lib/images";
import type { Product } from "@/types/product";

export interface Fact { label: string; value: string }

/** "פרטים בקצרה": רק שורות שיש להן נתון אמיתי. אין ערכי ברירת מחדל ואין ניחושים. */
export function productFacts(p: Product): Fact[] {
  const out: Fact[] = [];
  const add = (label: string, value: string | null | undefined) => { if (value && value.trim()) out.push({ label, value: value.trim() }); };
  add("מתאים ל", p.petTypes.map((t) => getPet(t)?.label).filter(Boolean).join(", "));
  const cat = getCategory(p.category), sub = getSubcategory(p.category, p.subcategory);
  add("קטגוריה", [cat?.label, sub && sub.id !== cat?.id ? sub.label : null].filter(Boolean).join(" / "));
  add("גודל חיה", p.petSize === "all" ? "כל הגדלים" : SIZES.find((s) => s.id === p.petSize)?.label);
  add("צבעים", COLORS.filter((c) => p.colors.includes(c.id)).map((c) => c.label).join(", "));
  add("חומר", p.materials.map((m) => getMaterial(m)?.label).filter(Boolean).join(", "));
  add("צורה", p.shapes.map((s) => getShape(s)?.label).filter(Boolean).join(", "));
  add("תכונות", (p.facets?.features ?? []).map(featureLabel).join(", "));
  add("מותג", p.brand);
  add("דגם", p.model);
  add("מק\"ט / ברקוד", p.eanUpcSku);
  add("חנות", sourceLabel(p.source, p.sourceLabel));
  if (p.rating !== null) add("דירוג בחנות", `${p.rating.toFixed(1)} מתוך 5`);
  const orders = p.extraDetails?.orders;
  if (typeof orders === "number" && orders > 0) add("הזמנות", `${new Intl.NumberFormat("he-IL").format(orders)} הזמנות בחנות`);
  return out;
}

/** האם יש אפשרויות בחירה אמיתיות (צבעים בעלי וריאציה או וריאנטים מאומתים). */
export function hasOptions(p: Product): boolean {
  return (p.colorVariants?.length ?? 0) > 1 || (p.variants?.length ?? 0) > 0;
}

/** תמונות לגלריה: ראשית, גלריה מה-API, תמונות צבעים ותמונות וריאנטים. ייחודיות (גם אם אותה תמונה בגדלים שונים), https בלבד. */
export function galleryItems(p: Product): { url: string; label?: string; color?: string }[] {
  const seen = new Set<string>();
  const items: { url: string; label?: string; color?: string }[] = [];
  const push = (url: string | undefined, label?: string, color?: string) => {
    if (!url || !/^https:\/\//i.test(url)) return;
    const k = imageKey(url);
    if (seen.has(k)) return;
    seen.add(k); items.push({ url, ...(label ? { label } : {}), ...(color ? { color } : {}) });
  };
  push(p.imageUrl);
  for (const u of p.galleryImages ?? []) push(u);
  for (const v of p.colorVariants ?? []) push(v.imageUrl, v.label, v.color);
  for (const v of p.variants ?? []) push(v.imageUrl, [v.color, v.size, v.type].filter(Boolean).join(" · ") || undefined);
  return items;
}

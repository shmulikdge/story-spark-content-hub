import { getCategory, getSubcategory } from "@/data/taxonomy";
import type { Article } from "@/types";
import type { Product } from "@/types/product";

/** מדריכים ומאמרים קשורים למוצר: אותה חיה, ודירוג לפי הופעת שם הקטגוריה/תת-הקטגוריה בכותרת, בתקציר או בנושא. */
export function relatedArticles(product: Pick<Product, "petTypes" | "category" | "subcategory">, articles: Article[], limit = 3): Article[] {
  const labels = [getCategory(product.category)?.label, getSubcategory(product.category, product.subcategory)?.label]
    .flatMap((l) => (l ?? "").split(/\s+/))
    .filter((w) => w.length >= 4);
  return articles
    .filter((a) => product.petTypes.includes(a.category as never))
    .map((a) => {
      const hay = `${a.titleHe} ${a.excerptHe} ${a.topic ?? ""}`;
      const score = labels.reduce((n, l) => n + (hay.includes(l) ? 1 : 0), 0) + (a.shopLinks?.some((s) => s.category === product.category) ? 2 : 0);
      return { a, score };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score || y.a.date.localeCompare(x.a.date))
    .slice(0, limit)
    .map((x) => x.a);
}

import { CATEGORIES } from "@/data/taxonomy";
import type { VideoCourse } from "@/types";

const words = (l: string) => l.split(/\s+/).filter((w) => w.length >= 4);
const hits = (hay: string, label: string) => words(label).reduce((n, w) => n + (hay.includes(w) ? 1 : 0), 0);

export interface CategoryLink { label: string; pet?: string; category: string; sub?: string }

/** קטגוריות וקישורי חנות שמתאימים לטקסט (כותרת, תקציר, נושא), בתוספת קישורי shopLinks של המאמר. */
export function recommendCategories(ctx: { pet?: string; text: string; shopLinks?: { label: string; pet: string; category: string; sub?: string }[] }, limit = 4): CategoryLink[] {
  const out: CategoryLink[] = (ctx.shopLinks ?? []).map((l) => ({ label: l.label, pet: l.pet, category: l.category, ...(l.sub ? { sub: l.sub } : {}) }));
  const scored = CATEGORIES.flatMap((c) => [
    { s: hits(ctx.text, c.label), link: { label: c.label, pet: ctx.pet, category: c.id } as CategoryLink },
    ...c.subcategories.filter((s) => !ctx.pet || s.pets.includes(ctx.pet as never)).map((s) => ({ s: hits(ctx.text, s.label) * 2, link: { label: s.label, pet: ctx.pet, category: c.id, sub: s.id } as CategoryLink })),
  ]).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  for (const { link } of scored) if (!out.some((o) => o.category === link.category && o.sub === link.sub)) out.push(link);
  return out.slice(0, limit);
}

/** מוצרים פעילים מתאימים לטקסט ולחיה: דורש לפחות התאמת קטגוריה אחת, כדי לא להציג מוצרים לא קשורים. */
export function recommendProducts(ctx: { pet?: string; text: string; shopLinks?: { category: string; sub?: string }[] }, products: Product[], limit = 4): Product[] {
  return products
    .filter((p) => p.isActive && (!ctx.pet || p.petTypes.includes(ctx.pet as never)))
    .map((p) => {
      const cat = getCategory(p.category);
      const sub = getSubcategory(p.category, p.subcategory);
      const score = (cat ? hits(ctx.text, cat.label) : 0) + (sub ? hits(ctx.text, sub.label) * 2 : 0) + (ctx.shopLinks?.some((l) => l.category === p.category && (!l.sub || l.sub === p.subcategory)) ? 3 : 0);
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.p.createdAt.localeCompare(a.p.createdAt))
    .slice(0, limit)
    .map((x) => x.p);
}

/** קורסים ושיעורים קשורים למוצר: אותה חיה, ודירוג לפי מילות קטגוריה בכותרת ובתיאור. */
export function relatedCourses(product: Pick<Product, "petTypes" | "category" | "subcategory">, courses: VideoCourse[], limit = 2): VideoCourse[] {
  const labels = [getCategory(product.category)?.label, getSubcategory(product.category, product.subcategory)?.label].filter((x): x is string => !!x);
  return courses
    .filter((c) => product.petTypes.includes(c.category))
    .map((c) => ({ c, score: labels.reduce((n, l) => n + hits(`${c.titleHe} ${c.descriptionHe}`, l), 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.c);
}

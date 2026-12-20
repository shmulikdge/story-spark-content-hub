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

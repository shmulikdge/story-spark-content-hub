import type { Article, ArticleShopLink } from "@/types";

const DOG_IMAGE = "https://images.pexels.com/photos/8434637/pexels-photo-8434637.jpeg?auto=compress&cs=tinysrgb&h=650&w=940";
const AUTHOR = "צוות פטבוטיק";
const DATE = "2026-12-10";

/** [כותרת, גוף (פסקאות מופרדות בשורה ריקה), האם "טיפ הצוות"] */
export type Section = [heading: string, body: string, tip?: boolean];

/** כלי עזר ליצירת מאמר בעברית. השדות באנגלית מקבלים את אותו טקסט כדי שלא יוצג ריק בשום שפה. */
export function dogArticle(
  id: string,
  title: string,
  excerpt: string,
  sections: Section[],
  shopLinks: Array<Omit<ArticleShopLink, "pet">>,
): Article {
  return {
    id,
    title,
    titleHe: title,
    excerpt,
    excerptHe: excerpt,
    author: AUTHOR,
    date: DATE,
    readTime: 5,
    category: "dogs",
    image: DOG_IMAGE,
    content: sections.map(([heading, body, tip]) => ({
      heading,
      headingHe: heading,
      body,
      bodyHe: body,
      ...(tip ? { isCuratorsTouch: true } : {}),
    })),
    shopLinks: shopLinks.map((l) => ({ ...l, pet: "dogs" })),
  };
}

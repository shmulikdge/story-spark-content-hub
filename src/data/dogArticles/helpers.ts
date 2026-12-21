import type { Article, ArticleShopLink } from "@/types";

const DOG_IMAGE = "https://images.pexels.com/photos/8434637/pexels-photo-8434637.jpeg?auto=compress&cs=tinysrgb&h=650&w=940";
const AUTHOR = "צוות Our Pet Path";
const DATE = "2026-12-10";

/** כיסוי לכל מאמר: אימוג'י שקשור לנושא וגוון רקע, כך שאין שני מאמרים זהים. */
const COVERS: Record<string, [string, number]> = {
  "dog-leash-pulling": ["🦮", 150], "dog-potty-training": ["🧻", 45], "dog-home-alone": ["🛋️", 270], "dog-clicker-training": ["🎯", 20],
  "dog-new-puppy-checklist": ["🐶", 35], "dog-nail-trimming": ["✂️", 200], "dog-shedding": ["🪮", 25], "dog-night-walks": ["🌙", 235],
  "dog-small-breed-bed-harness": ["🐩", 330], "dog-large-breed-durable-gear": ["🐕‍🦺", 15], "dog-curly-coat-grooming": ["🧼", 190],
  "dog-flea-tick-protection": ["🪲", 95], "dog-oral-hygiene": ["🦷", 175], "dog-first-aid-kit": ["🩹", 5], "dog-senior-mobility": ["🦴", 55],
  "dog-fast-eaters": ["🥣", 30], "dog-food-storage": ["🥫", 80], "dog-travel-food-water": ["🧳", 205],
  "dog-puzzle-games-15-minutes": ["🧩", 280], "dog-toys-when-at-work": ["🎾", 120], "dog-summer-water-games": ["💦", 195],
};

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
    cover: { emoji: COVERS[id]?.[0] ?? "🐕", hue: COVERS[id]?.[1] ?? 150 },
    shopLinks: shopLinks.map((l) => ({ ...l, pet: "dogs" })),
  };
}

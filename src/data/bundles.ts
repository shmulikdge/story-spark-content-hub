import type { Slot } from "@/lib/curation";

export interface Bundle {
  slug: string;
  he: { title: string; blurb: string };
  en: { title: string; blurb: string };
  /** כל משבצת בוחרת את המוצר הפופולרי ביותר שמתאים לה, בלי חזרות בין משבצות. */
  slots: Slot[];
}

export const BUNDLES: Bundle[] = [
  {
    slug: "puppy-starter-kit",
    he: { title: "ערכת התחלה לגור כלבים", blurb: "מיטה, צעצוע לעיסה, קערה ורצועה: הבסיס לימים הראשונים בבית." },
    en: { title: "Puppy Starter Kit", blurb: "A bed, a chew toy, a bowl and a leash: the basics for the first days at home." },
    slots: [
      { pet: "dogs", category: "beds" },
      { pet: "dogs", category: "toys", sub: "chew" },
      { pet: "dogs", category: "food", sub: "bowls" },
      { pet: "dogs", category: "travel", sub: "walking" },
    ],
  },
  {
    slug: "cat-travel-kit",
    he: { title: "ערכת נסיעה לחתול", blurb: "תיבת נשיאה, מושב או כיסוי לרכב, קערת מים ושמיכה נוחה לדרך." },
    en: { title: "Cat Travel Kit", blurb: "A carrier, a car seat or seat cover, a water bowl and a cozy bed for the road." },
    slots: [
      { pet: "cats", category: "travel", sub: "carriers" },
      { pet: "cats", category: "travel" },
      { pet: "cats", category: "food", sub: "water" },
      { pet: "cats", category: "beds" },
    ],
  },
  {
    slug: "interactive-play-pack",
    he: { title: "חבילת צעצועי אינטראקציה", blurb: "צעצועים שמעסיקים את הראש ואת הגוף ומקטינים שעמום בבית." },
    en: { title: "Interactive Play Pack", blurb: "Toys that keep mind and body busy and cut boredom at home." },
    slots: [
      { pet: "dogs", category: "toys", sub: "interactive" },
      { pet: "dogs", category: "toys", sub: "chew" },
      { pet: "cats", category: "toys", sub: "interactive" },
      { pet: "cats", category: "toys", sub: "scratch" },
    ],
  },
];

export const BUNDLES_COPY = {
  he: { title: "ערכות מוכנות", intro: "חבילות מוצרים שנבחרות אוטומטית מהקטלוג לפי דירוג והזמנות, כך שהן מתעדכנות לבד.", home: "דף הבית", note: "המוצרים נרכשים בנפרד באתרי המקור.", empty: "הערכה תתמלא כשיתווספו עוד מוצרים מתאימים.", shipping: "משלוח", items: "מוצרים בערכה" },
  en: { title: "Curated starter bundles", intro: "Product sets picked automatically from our catalog by rating and orders, so they stay up to date.", home: "Home", note: "Items are purchased separately on their source stores.", empty: "This bundle will fill in as more matching products are added.", shipping: "Shipping", items: "items in this bundle" },
} as const;

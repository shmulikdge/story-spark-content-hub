import type { Slot } from "@/lib/curation";

export interface BestOf {
  slug: string;
  filter: Slot;
  he: { title: string; h1: string; intro: string; guide: string };
  en: { title: string; h1: string; intro: string; guide: string };
}

export const BEST_OF: BestOf[] = [
  {
    slug: "large-dog-beds",
    filter: { pet: "dogs", category: "beds", size: "large" },
    he: {
      title: "מיטות לכלבים גדולים", h1: "המיטות הכי טובות לכלבים גדולים",
      intro: "מיטה לכלב גדול צריכה לשאת משקל, לתמוך במפרקים ולעמוד בשימוש יומיומי. ריכזנו מיטות מהחנויות השונות, מסודרות לפי דירוג והזמנות.",
      guide: "בדקו שאורך המיטה גדול מאורך הכלב כשהוא נמתח, ושמידות המוצר מצוינות בסנטימטרים. מילוי קצף זיכרון או ספוג צפוף מתאים לכלבים כבדים ומבוגרים. כיסוי נשלף שניתן לכביסה חוסך הרבה טרחה, ובסיס מונע החלקה שומר על המיטה במקום.",
    },
    en: {
      title: "Large dog beds", h1: "The best beds for large dogs",
      intro: "A bed for a large dog has to carry weight, support joints and survive daily use. These beds come from our partner stores, ranked by rating and orders.",
      guide: "Make sure the bed is longer than your dog stretched out, and that the listing gives dimensions in centimetres. Memory foam or dense fill suits heavy and senior dogs. A removable washable cover saves effort, and a non-slip base keeps the bed in place.",
    },
  },
  {
    slug: "airline-approved-cat-carriers",
    filter: { pet: "cats", category: "travel", sub: "carriers" },
    he: {
      title: "תיבות נשיאה לחתולים לטיסה", h1: "תיבות נשיאה לחתולים שמתאימות לטיסה",
      intro: "תיבת נשיאה לטיסה צריכה להיות קלה, מאווררת ובמידות שמתאימות למושב. הנה תיבות נשיאה לחתולים מהקטלוג שלנו.",
      guide: "כל חברת תעופה קובעת מידות ומשקל משלה, ולכן בדקו את הדרישות של החברה שלכם לפני הרכישה. חפשו תיבה רכה או קשיחה עם אוורור בכמה צדדים, רוכסנים נעילים ופתח עליון לנוחות. אישור של חברת תעופה אינו מובטח לאף מוצר, והתאמה סופית נבדקת מול החברה.",
    },
    en: {
      title: "Cat carriers for flights", h1: "Cat carriers suited to air travel",
      intro: "An in-cabin carrier should be light, well ventilated and sized for the seat. Here are cat carriers from our catalog.",
      guide: "Every airline sets its own size and weight limits, so check yours before buying. Look for a soft or hard carrier with ventilation on several sides, locking zippers and a top opening. No product is guaranteed to be approved; always confirm with your airline.",
    },
  },
  {
    slug: "heavy-chewer-dog-toys",
    filter: { pet: "dogs", category: "toys", sub: "chew" },
    he: {
      title: "צעצועים לכלבים נגסנים", h1: "צעצועים לכלבים שנוגסים חזק",
      intro: "כלבים נגסנים מפרקים צעצועים רגילים תוך דקות. אלה צעצועי לעיסה מהקטלוג, מסודרים לפי דירוג והזמנות.",
      guide: "בחרו חומר עבה כמו גומי קשיח או ניילון עמיד, ובגודל שלא ניתן לבלוע. החליפו צעצוע שנסדק או איבד חתיכות, והשגיחו על הכלב בזמן משחק. מרקם מחוספס או חלול למילוי חטיף מאריכים את הענין.",
    },
    en: {
      title: "Heavy chewer dog toys", h1: "Toys for dogs that chew hard",
      intro: "Heavy chewers destroy ordinary toys in minutes. These chew toys come from our catalog, ranked by rating and orders.",
      guide: "Choose thick material such as hard rubber or durable nylon, in a size that cannot be swallowed. Replace any toy that cracks or loses pieces, and supervise play. Textured surfaces or hollow designs for treats keep interest longer.",
    },
  },
];

export const bestBySlug = (slug: string) => BEST_OF.find((b) => b.slug === slug);

export const BEST_COPY = {
  he: { home: "דף הבית", all: "כל המדריכים", empty: "עוד אין כאן מוצרים מתאימים. הדף יתמלא כשיתווספו מוצרים.", count: (n: number) => `${n} מוצרים`, guideTitle: "איך בוחרים", disclosure: "קישורי שותפים: ייתכן שנקבל עמלה ללא עלות נוספת עבורכם.", more: "לכל המוצרים בחנות" },
  en: { home: "Home", all: "All buying guides", empty: "No matching products yet. This page fills in as products are added.", count: (n: number) => `${n} products`, guideTitle: "How to choose", disclosure: "Affiliate links: we may earn a commission at no extra cost to you.", more: "Browse all products" },
} as const;

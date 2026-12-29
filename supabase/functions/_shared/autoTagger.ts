// מתייג אוטומטי דטרמיניסטי (בלי AI): מפרק כותרת/תיאור באנגלית או בעברית לתגיות מובנות.
// קובץ טהור בלי תלויות, כדי שישמש גם פונקציות Edge וגם את האפליקציה (ייבוא CSV וחיפוש).

export type PetKind = "dogs" | "cats" | "rodents" | "fish" | "birds";
export type PetSize = "small" | "medium" | "large" | "all";
export type UseCase = "no_pull" | "anxiety" | "hygiene" | "travel" | "training" | "interactive" | "feeding" | "comfort";

export interface AutoTags {
  petTypes: PetKind[];
  petSize: PetSize | null;
  useCases: UseCase[];
  colors: string[];
  materials: string[];
  bestFor: string;
  notFor: string;
}

const HE_PREFIX = "[הולבכמש]{0,2}";
const HE_BEFORE = "(?<![\\u05D0-\\u05EA])";

/** התאמה למילה באנגלית (גבולות מילה, ריבוי אופציונלי) או בעברית (עם אותיות שימוש מקדימות). */
function matcher(en: string[], he: string[]): RegExp {
  const parts: string[] = [];
  if (en.length) parts.push(`\\b(?:${en.join("|")})s?\\b`);
  if (he.length) parts.push(`${HE_BEFORE}${HE_PREFIX}(?:${he.join("|")})`);
  return new RegExp(parts.join("|"), "iu");
}

const PETS: Record<PetKind, RegExp> = {
  dogs: matcher(["dog", "puppy", "canine"], ["כלב", "כלבים", "כלבה", "גור כלבים", "גורי כלבים"]),
  cats: matcher(["cat", "kitten", "feline", "kitty"], ["חתול", "חתולה", "חתולים", "גור חתולים"]),
  rodents: matcher(["hamster", "guinea pig", "gerbil", "chinchilla", "rabbit", "bunny", "rat", "ferret"], ["אוגר", "שרקן", "ארנב", "ארנבים", "חולדה", "גרביל", "צ'ינצ'ילה", "מכרסם", "מכרסמים"]),
  fish: matcher(["fish", "aquarium", "betta", "goldfish"], ["דג", "דגים", "אקווריום"]),
  birds: matcher(["bird", "parrot", "budgie", "cockatiel", "canary", "parakeet"], ["ציפור", "ציפורים", "תוכי", "תוכים", "קנרית", "דרור"]),
};

const SIZE_PATTERNS: [Exclude<PetSize, "all">, RegExp][] = [
  ["small", matcher(["small", "mini", "xs", "toy", "tiny", "petite"], ["קטן", "קטנה", "קטנים", "זעיר", "מיני", "גזעים קטנים"])],
  ["medium", matcher(["medium"], ["בינוני", "בינונית", "בינוניים"])],
  ["large", matcher(["large", "big", "xl", "giant", "extra large"], ["גדול", "גדולה", "גדולים", "ענק", "ענקי"])],
];
const ALL_SIZES = matcher(["all sizes", "all breeds", "one size", "adjustable"], ["כל הגדלים", "כל הגזעים", "מידה אחת", "מתכוונן", "מתכווננת"]);

const USE_CASES: [UseCase, RegExp][] = [
  ["no_pull", matcher(["no[- ]?pull", "anti[- ]?pull", "front[- ]?clip", "pull[- ]?proof"], ["נגד משיכה", "אל משיכה", "ללא משיכה", "מונע משיכה", "מניעת משיכה"])],
  ["anxiety", matcher(["anxiety", "calming", "anti[- ]?anxiety", "stress relief", "pheromone", "soothing"], ["חרדה", "חרדות", "מרגיע", "מרגיעה", "הרגעה", "פרומונים"])],
  ["hygiene", matcher(["grooming", "brush", "shampoo", "nail clipper", "nail trimmer", "deshedding", "toothbrush", "dental", "litter", "waste bag", "poop bag", "pooper", "wipes"], ["היגיינה", "מברשת", "שמפו", "גזירת ציפורניים", "גוזז ציפורניים", "הסרת שיער", "מברשת שיניים", "חול חתולים", "שקיות", "מגבונים", "טיפוח"])],
  ["travel", matcher(["travel", "carrier", "car seat", "seat belt", "portable", "foldable", "crate", "backpack"], ["נסיעה", "נסיעות", "טיול", "מנשא", "תיק נשיאה", "חגורת בטיחות", "נייד", "מתקפל", "תיק גב"])],
  ["training", matcher(["training", "clicker", "whistle", "treat pouch", "trainer"], ["אילוף", "קליקר", "שריקה", "אימון", "מאלף"])],
  ["interactive", matcher(["interactive", "puzzle", "treat dispenser", "snuffle", "lick mat", "smart toy", "automatic ball"], ["אינטראקטיבי", "אינטראקטיבית", "פאזל", "משחק חכם", "מחצלת ליקוק", "מחצלת הרחה"])],
  ["feeding", matcher(["bowl", "feeder", "slow feeder", "water fountain", "fountain", "dispenser"], ["קערה", "קערת אוכל", "מזין", "מזרקת מים", "מזרקה", "האכלה"])],
  ["comfort", matcher(["bed", "mattress", "cushion", "blanket", "cooling mat", "orthopedic"], ["מיטה", "מיטת", "מזרן", "כרית", "שמיכה", "מחצלת קירור", "אורתופדי"])],
];

const COLORS: [string, RegExp][] = [
  ["black", matcher(["black"], ["שחור", "שחורה", "שחורים"])],
  ["white", matcher(["white"], ["לבן", "לבנה", "לבנים"])],
  ["gray", matcher(["gray", "grey"], ["אפור", "אפורה", "אפורים"])],
  ["brown", matcher(["brown", "coffee", "chocolate"], ["חום", "חומה", "חומים"])],
  ["beige", matcher(["beige", "khaki", "cream", "tan"], ["בז'", "בז", "קרם", "חאקי"])],
  ["blue", matcher(["blue", "navy"], ["כחול", "כחולה", "כחולים", "נייבי"])],
  ["green", matcher(["green"], ["ירוק", "ירוקה", "ירוקים"])],
  ["red", matcher(["red", "burgundy"], ["אדום", "אדומה", "אדומים", "בורדו"])],
  ["pink", matcher(["pink"], ["ורוד", "ורודה", "ורודים"])],
  ["yellow", matcher(["yellow"], ["צהוב", "צהובה", "צהובים"])],
  ["purple", matcher(["purple", "violet"], ["סגול", "סגולה", "סגולים"])],
  ["orange", matcher(["orange"], ["כתום", "כתומה", "כתומים"])],
];

const MATERIALS: [string, RegExp][] = [
  ["plush", matcher(["plush", "fluffy", "fleece", "faux fur"], ["פרוותי", "פלאפי", "פליס", "פרווה"])],
  ["leather", matcher(["leather", "pu leather", "faux leather"], ["עור", "דמוי עור"])],
  ["foam", matcher(["foam", "memory foam"], ["קצף", "ספוג", "ממוריפום"])],
  ["cotton", matcher(["cotton", "canvas"], ["כותנה", "קנבס"])],
  ["wood", matcher(["wood", "wooden", "bamboo"], ["עץ", "במבוק"])],
  ["plastic", matcher(["plastic", "silicone", "abs"], ["פלסטיק", "סיליקון"])],
  ["metal", matcher(["metal", "stainless steel", "steel", "aluminum", "aluminium"], ["מתכת", "נירוסטה", "פלדה", "אלומיניום"])],
  ["wicker", matcher(["wicker", "rattan", "straw"], ["נצרים", "ראטן", "קש"])],
  ["fabric", matcher(["fabric", "oxford", "nylon", "polyester", "mesh", "linen"], ["בד", "ניילון", "פוליאסטר", "רשת"])],
];

const PET_LABEL: Record<PetKind, string> = { dogs: "כלבים", cats: "חתולים", rodents: "מכרסמים", fish: "דגים", birds: "ציפורים" };
const USE_LABEL: Record<UseCase, string> = {
  no_pull: "מניעת משיכה ברצועה", anxiety: "הרגעה וחרדה", hygiene: "היגיינה וטיפוח", travel: "נסיעות וטיולים",
  training: "אילוף", interactive: "משחק אינטראקטיבי", feeding: "האכלה ושתייה", comfort: "נוחות ומנוחה",
};
const SIZE_LABEL: Record<PetSize, string> = { small: "גזעים קטנים", medium: "גזעים בינוניים", large: "גזעים גדולים", all: "כל הגדלים" };

const clean = (...texts: Array<string | null | undefined>) => texts.filter(Boolean).join(" \n ").replace(/\s+/g, " ").slice(0, 4000);

/** מחלץ תגיות מכותרת ותיאור. כל מחרוזת ריקה/חסרה מתעלמים ממנה. */
export function autoTag(...texts: Array<string | null | undefined>): AutoTags {
  const text = clean(...texts);
  const petTypes = (Object.keys(PETS) as PetKind[]).filter((k) => PETS[k].test(text));
  const sizes = SIZE_PATTERNS.filter(([, re]) => re.test(text)).map(([s]) => s);
  const petSize: PetSize | null = ALL_SIZES.test(text) || sizes.length > 1 ? "all" : sizes[0] ?? null;
  const useCases = USE_CASES.filter(([, re]) => re.test(text)).map(([u]) => u);
  const colors = COLORS.filter(([, re]) => re.test(text)).map(([c]) => c);
  const materials = MATERIALS.filter(([, re]) => re.test(text)).map(([m]) => m);

  const bits = [petTypes.length === 1 ? `מתאים ל${PET_LABEL[petTypes[0]!]}` : petTypes.length > 1 ? `מתאים ל${petTypes.map((p) => PET_LABEL[p]).join(" ו")}` : "", petSize ? SIZE_LABEL[petSize] : "", useCases.length ? `שימוש עיקרי: ${useCases.slice(0, 2).map((u) => USE_LABEL[u]).join(", ")}` : ""].filter(Boolean);
  const bestFor = bits.join(" · ");
  const notFor =
    petSize === "small" ? "פחות מתאים לגזעים גדולים"
    : petSize === "large" ? "פחות מתאים לגזעים קטנים"
    : petTypes.length === 1 ? `מיועד ל${PET_LABEL[petTypes[0]!]} בלבד`
    : "";
  return { petTypes, petSize, useCases, colors, materials, bestFor, notFor };
}

const union = <T,>(a: readonly T[] | null | undefined, b: readonly T[]) => [...new Set([...(a ?? []), ...b])];

export interface TaggableProduct {
  petTypes?: string[];
  petSize?: PetSize | null;
  useCases?: string[];
  colors?: string[];
  materials?: string[];
  bestFor?: string;
  notFor?: string;
  tagsManual?: boolean;
}

/**
 * ממזג תגיות אוטומטיות למוצר. עריכה ידנית (tagsManual) לעולם לא נדרסת.
 * אחרת: מערכים מאוחדים (לא מוחקים מה שכבר שם), ושדות טקסט/גודל מתמלאים רק אם ריקים.
 */
export function mergeAutoTags<T extends TaggableProduct>(product: T, tags: AutoTags): T {
  if (product.tagsManual) return product;
  return {
    ...product,
    petTypes: product.petTypes?.length ? product.petTypes : tags.petTypes,
    petSize: product.petSize ?? tags.petSize,
    useCases: union(product.useCases, tags.useCases),
    colors: union(product.colors, tags.colors),
    materials: union(product.materials, tags.materials),
    bestFor: product.bestFor?.trim() ? product.bestFor : tags.bestFor,
    notFor: product.notFor?.trim() ? product.notFor : tags.notFor,
  };
}

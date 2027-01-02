/**
 * עץ הקטלוג: חיה ← קטגוריה ← תת-קטגוריה.
 * זה המקום היחיד שבו מוסיפים או משנים קטגוריות.
 * ב-DB נשמרים המזהים (באנגלית); התוויות בעברית נמצאות כאן.
 */
export const PETS = [
  { id: "dogs", label: "כלבים", emoji: "🐶" },
  { id: "cats", label: "חתולים", emoji: "🐱" },
  { id: "rodents", label: "מכרסמים", emoji: "🐹" },
  { id: "fish", label: "דגים", emoji: "🐠" },
  { id: "birds", label: "תוכים", emoji: "🦜" },
] as const;

export type PetId = (typeof PETS)[number]["id"];

export interface Subcategory {
  id: string;
  label: string;
  pets: PetId[];
}

export interface Category {
  id: string;
  label: string;
  emoji: string;
  subcategories: Subcategory[];
}

const sub = (id: string, label: string, ...pets: PetId[]): Subcategory => ({ id, label, pets });

export const CATEGORIES: Category[] = [
  {
    id: "beds",
    label: "מיטות ומנוחה",
    emoji: "🛏️",
    subcategories: [
      sub("beds", "מיטות וספות", "dogs", "cats"),
      sub("mats", "מזרנים", "dogs", "cats", "rodents"),
      sub("blankets", "שמיכות וכריות", "dogs", "cats"),
      sub("elevated", "מיטות מוגבהות", "dogs", "cats"),
      sub("cooling-mats", "משטחי קירור", "dogs", "cats"),
      sub("cooling-beds", "מיטות קירור", "dogs", "cats"),
    ],
  },
  {
    id: "homes",
    label: "בתים וכלובים",
    emoji: "🏠",
    subcategories: [
      sub("indoor", "בתים ומערות", "dogs", "cats", "rodents"),
      sub("outdoor", "מלונות ואוהלים", "dogs", "cats"),
      sub("cages", "כלובים ומתחמים", "dogs", "cats", "rodents", "birds"),
      sub("cage-accessories", "אביזרים לכלוב", "rodents", "birds"),
      sub("perches", "מעמדים", "birds"),
    ],
  },
  {
    id: "grooming",
    label: "טיפוח ורחצה",
    emoji: "🛁",
    subcategories: [
      sub("brushes", "מברשות וכפפות", "dogs", "cats", "rodents"),
      sub("washing", "מקלחונים ואמבטיות", "dogs", "cats"),
      sub("drying", "מגבות וייבוש", "dogs", "cats"),
      sub("care", "אביזרי טיפול", "dogs", "cats"),
    ],
  },
  {
    id: "food",
    label: "אוכל והאכלה",
    emoji: "🍖",
    subcategories: [
      sub("food", "מזון וחטיפים", "dogs", "cats", "rodents", "fish", "birds"),
      sub("bowls", "קערות ומתקני האכלה", "dogs", "cats", "rodents", "fish", "birds"),
      sub("water", "מתקני שתייה", "dogs", "cats", "rodents", "birds"),
    ],
  },
  {
    id: "toys",
    label: "צעצועים",
    emoji: "🎾",
    subcategories: [
      sub("chew", "צעצועי לעיסה", "dogs", "rodents", "birds"),
      sub("interactive", "חשיבה והעשרה", "dogs", "cats", "birds"),
      sub("scratch", "גירוד וטיפוס", "cats"),
      sub("wheels", "גלגלים ומנהרות", "rodents", "cats"),
      sub("swings", "נדנדות וסולמות", "birds"),
    ],
  },
  {
    id: "travel",
    label: "טיולים ונסיעות",
    emoji: "🚗",
    subcategories: [
      sub("collars", "קולרים ומעקב", "dogs", "cats"),
      sub("walking", "רצועות ורתמות", "dogs", "cats"),
      sub("car-seats", "מושבים לרכב", "dogs", "cats"),
      sub("seat-covers", "כיסויים לרכב", "dogs", "cats"),
      sub("carriers", "תיקים ומנשאים", "dogs", "cats", "rodents", "birds"),
    ],
  },
  {
    id: "accessories",
    label: "אביזרים",
    emoji: "🧺",
    subcategories: [
      sub("stairs", "מדרגות ורמפות", "dogs", "cats"),
      sub("hygiene", "ניקיון והיגיינה", "dogs", "cats", "rodents", "birds"),
      sub("fashion", "ביגוד ואקססוריז", "dogs", "cats"),
    ],
  },
  {
    id: "aquarium",
    label: "ציוד לאקווריום",
    emoji: "🫧",
    subcategories: [
      sub("filters", "סינון ואוויר", "fish"),
      sub("lighting", "תאורה וחימום", "fish"),
      sub("decor", "קישוטים לאקווריום", "fish"),
      sub("feeding", "האכלה", "fish"),
    ],
  },
];

export const COLORS = [
  { id: "black", label: "שחור", hex: "#1f2937" },
  { id: "white", label: "לבן", hex: "#ffffff" },
  { id: "gray", label: "אפור", hex: "#9ca3af" },
  { id: "brown", label: "חום", hex: "#8b5a2b" },
  { id: "beige", label: "בז'", hex: "#e6d6b5" },
  { id: "blue", label: "כחול", hex: "#3b82f6" },
  { id: "green", label: "ירוק", hex: "#22c55e" },
  { id: "red", label: "אדום", hex: "#ef4444" },
  { id: "pink", label: "ורוד", hex: "#f472b6" },
  { id: "yellow", label: "צהוב", hex: "#facc15" },
  { id: "purple", label: "סגול", hex: "#a855f7" },
  { id: "orange", label: "כתום", hex: "#f97316" },
] as const;

export const getColor = (id?: string) => COLORS.find((c) => c.id === id);
export const getPet = (id?: string) => PETS.find((p) => p.id === id);
export const getCategory = (id?: string) => CATEGORIES.find((c) => c.id === id);
export const getSubcategory = (categoryId?: string, subId?: string) =>
  getCategory(categoryId)?.subcategories.find((s) => s.id === subId);

/** הקטגוריות (ותתי-הקטגוריות) שרלוונטיות לחיה מסוימת. */
export function categoriesForPet(pet?: PetId): Category[] {
  if (!pet) return CATEGORIES;
  return CATEGORIES.map((c) => ({
    ...c,
    subcategories: c.subcategories.filter((s) => s.pets.includes(pet)),
  })).filter((c) => c.subcategories.length > 0);
}

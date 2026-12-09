// מיפוי חכם משמות וריאציות צבע (כפי שהן מגיעות מ-AliExpress, באנגלית או בעברית) למזהי הצבעים של האתר.
// הקובץ נטול תלויות. עותק זהה נמצא ב-supabase/functions/fetch-aliexpress-product/colors.ts
// (פונקציות Edge לא יכולות לייבא מ-src), ולכן כל שינוי כאן חייב להיעשות גם שם.

export type ColorId =
  | "black" | "white" | "gray" | "brown" | "beige"
  | "blue" | "green" | "red" | "pink" | "yellow" | "purple" | "orange";

/** הצבעים שמוצגים בבורר הצבעים בקטלוג, לפי הסדר. */
export const FILTER_COLOR_IDS: ColorId[] = ["black", "white", "gray", "brown", "beige", "blue", "red", "green", "pink", "yellow", "purple", "orange"];

const WORDS: Record<ColorId, string[]> = {
  black: ["black", "jet", "onyx", "שחור", "שחורה", "שחורים"],
  white: ["white", "snow", "לבן", "לבנה", "לבנים"],
  gray: ["gray", "grey", "silver", "slate", "charcoal", "אפור", "אפורה", "כסוף", "כסף"],
  brown: ["brown", "coffee", "chocolate", "camel", "wood", "wooden", "walnut", "חום", "חומה"],
  beige: ["beige", "khaki", "cream", "ivory", "sand", "tan", "apricot", "בז", "קרם", "שנהב"],
  blue: ["blue", "navy", "sky", "cyan", "azure", "turquoise", "teal", "denim", "כחול", "כחולה", "תכלת", "טורקיז"],
  green: ["green", "olive", "mint", "army", "lime", "emerald", "ירוק", "ירוקה", "זית", "מנטה"],
  red: ["red", "wine", "burgundy", "maroon", "crimson", "scarlet", "אדום", "אדומה", "בורדו"],
  pink: ["pink", "rose", "magenta", "fuchsia", "blush", "peach", "ורוד", "ורודה", "פוקסיה"],
  yellow: ["yellow", "gold", "golden", "mustard", "צהוב", "צהובה", "זהב"],
  purple: ["purple", "violet", "lavender", "lilac", "סגול", "סגולה", "לילך"],
  orange: ["orange", "coral", "כתום", "כתומה", "קורל"],
};

const LOOKUP = new Map<string, ColorId>();
for (const [id, words] of Object.entries(WORDS) as [ColorId, string[]][]) {
  for (const w of words) LOOKUP.set(w, id);
}

const tokens = (text: string) =>
  text
    .toLowerCase()
    .replace(/['"׳״]/g, "")
    .split(/[^a-z֐-׿]+/)
    .filter(Boolean);

/** שם וריאציה קצר ("Light Blue", "rose red", "כחול כהה") -> צבע אחד. במילים מורכבות המילה האחרונה קובעת. */
export function colorFromName(name: string): ColorId | null {
  let found: ColorId | null = null;
  for (const t of tokens(name)) {
    const id = LOOKUP.get(t);
    if (id) found = id;
  }
  return found;
}

/** טקסט חופשי (כותרת מוצר) -> רשימת צבעים. יותר משלושה צבעים נחשב "צבעוני" ולא מסווג. */
export function colorsFromText(text: string): ColorId[] {
  const seen = new Set<ColorId>();
  for (const t of tokens(text)) {
    const id = LOOKUP.get(t);
    if (id) seen.add(id);
  }
  return seen.size > 3 ? [] : [...seen];
}

export interface ColorVariant {
  color: ColorId;
  /** השם המקורי כפי שהגיע מ-AliExpress */
  label: string;
  imageUrl?: string;
}

/**
 * מאחד וריאציות: צבע אחד לכל היותר פעם אחת (הראשונה זוכה), ומסנן שמות שלא זוהו.
 * מקבל זוגות [שם, תמונה אופציונלית].
 */
export function buildColorVariants(entries: Array<[string, string | undefined]>): ColorVariant[] {
  const byColor = new Map<ColorId, ColorVariant>();
  for (const [label, imageUrl] of entries) {
    const color = colorFromName(label);
    if (!color || byColor.has(color)) continue;
    byColor.set(color, { color, label: label.trim().slice(0, 60), ...(imageUrl ? { imageUrl } : {}) });
  }
  return [...byColor.values()].slice(0, 12);
}

/** כל מה שידוע על צבעי המוצר: צבעים שנשמרו, וריאציות, והסקה מהכותרת. ללא כפילויות. */
export function mergeColors(stored: string[], variants: ColorVariant[], ...titles: Array<string | null | undefined>): string[] {
  const out = new Set<string>(stored);
  for (const v of variants) out.add(v.color);
  if (!out.size) {
    for (const title of titles) for (const c of colorsFromText(title ?? "")) out.add(c);
  }
  return [...out];
}

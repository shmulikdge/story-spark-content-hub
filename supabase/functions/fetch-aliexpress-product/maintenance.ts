// תחזוקת קטלוג מצד השרת: סנכרון + ניקוי כפילויות + הסרת מוצרים לא זמינים, וייבוא לקטגוריות ריקות.
// הלוגיקה כאן תלויה רק בממשק קטן (Db ו-Api) כדי שאפשר יהיה לבדוק אותה בלי רשת וללא Deno.
import {
  AliExpressError,
  extractProductId,
  isAliExpressHost,
  parseProductDetails,
  parseProductQuery,
  parsePromotionLinks,
  type EmptyPet,
  type ImportedProduct,
} from "./aliexpress.ts";
import { mergeColors, type ColorVariant } from "./colors.ts";
import { inferAttributes } from "./attributes.ts";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Db = { from: (table: string) => any };

export interface Api {
  call: (method: string, params: Record<string, string>) => Promise<Record<string, unknown>>;
  trackingId: string;
  /** פרמטרים משותפים (מטבע, מדינה, tracking_id) */
  common: Record<string, string>;
}

export class MaintenanceError extends Error {
  constructor(public code: "DB_ERROR" | "DB_BLOCKED") {
    super(code);
  }
}

export interface Row {
  id: string;
  aliexpress_product_id: string | null;
  title: string;
  original_title: string | null;
  affiliate_link: string;
  price: number | null;
  original_price: number | null;
  image_url: string | null;
  rating: number | null;
  colors: string[] | null;
  created_at: string;
  is_active?: boolean;
  color_variants?: unknown;
}

const BASE_COLUMNS = "id,aliexpress_product_id,title,original_title,affiliate_link,price,original_price,image_url,rating,colors,created_at";
const EXTRA_COLUMNS = "is_active,color_variants";
const PAGE = 1000;
const DETAIL_CHUNK = 20;
const LINK_CHUNK = 50;

const detailUrl = (id: string) => `https://www.aliexpress.com/item/${id}.html`;
const hasHebrew = (text: string) => /[֐-׿]/.test(text);

async function mapPool<T>(items: T[], size: number, fn: (item: T) => Promise<void>) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) await fn(items[next++]!);
    }),
  );
}

const chunks = <T>(items: T[], size: number): T[][] => {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
};

/** האם המיגרציה של is_active/color_variants כבר רצה. בלי היא הפונקציה עובדת במצב "מחיקה". */
async function hasExtraColumns(db: Db): Promise<boolean> {
  const { error } = await db.from("products").select("is_active,last_checked_at,color_variants").limit(1);
  return !error;
}

async function fetchRows(db: Db, extras: boolean): Promise<Row[]> {
  const all: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("products")
      .select(extras ? `${BASE_COLUMNS},${EXTRA_COLUMNS}` : BASE_COLUMNS)
      .order("created_at", { ascending: true })
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new MaintenanceError("DB_ERROR");
    for (const r of data as Row[]) {
      all.push({ ...r, price: r.price === null ? null : Number(r.price), original_price: r.original_price === null ? null : Number(r.original_price) });
    }
    if (data.length < PAGE) return all;
  }
}

/* ------------------------------ כפילויות ------------------------------ */

export const normalizeTitle = (title: string) =>
  title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** מפתח קישור: מזהה מוצר אם אפשר לחלץ אותו, אחרת host+path בלי פרמטרים. */
export function linkKey(link: string): string | null {
  let url: URL;
  try { url = new URL(link); } catch { return null; }
  const id = isAliExpressHost(url.hostname) ? extractProductId(link) : null;
  if (id) return `id:${id}`;
  const path = url.pathname.replace(/\/+$/, "");
  return path && path !== "" ? `link:${url.hostname.toLowerCase()}${path}` : null;
}

function keysOf(r: Row): string[] {
  const keys: string[] = [];
  if (r.aliexpress_product_id) keys.push(`id:${r.aliexpress_product_id}`);
  const lk = linkKey(r.affiliate_link);
  if (lk) keys.push(lk);
  const t = normalizeTitle(r.title);
  if (t.length >= 8) keys.push(`title:${t}`);
  return keys;
}

const keeperScore = (r: Row) =>
  (r.is_active === false ? 0 : 8) +
  (hasHebrew(r.title) ? 4 : 0) +
  (r.aliexpress_product_id ? 2 : 0) +
  (r.price !== null ? 1 : 0) +
  (r.image_url ? 1 : 0);

export interface DuplicateGroup { keep: Row; remove: Row[] }

/** מקבץ רשומות שחולקות מזהה AliExpress, קישור או כותרת זהים, ובוחר את הרשומה הטובה ביותר מכל קבוצה. */
export function findDuplicateGroups(rows: Row[]): DuplicateGroup[] {
  const parent = new Map<string, string>(rows.map((r) => [r.id, r.id]));
  const find = (x: string): string => {
    while (parent.get(x) !== x) {
      parent.set(x, parent.get(parent.get(x)!)!);
      x = parent.get(x)!;
    }
    return x;
  };
  const owner = new Map<string, string>();
  for (const r of rows) {
    for (const key of keysOf(r)) {
      const other = owner.get(key);
      if (other === undefined) owner.set(key, r.id);
      else parent.set(find(r.id), find(other));
    }
  }
  const groups = new Map<string, Row[]>();
  for (const r of rows) {
    const root = find(r.id);
    groups.set(root, [...(groups.get(root) ?? []), r]);
  }
  return [...groups.values()]
    .filter((g) => g.length > 1)
    .map((g) => {
      // הציון הגבוה זוכה; בשוויון הרשומה הוותיקה (הקישור שלה כבר ברחוב)
      const sorted = [...g].sort((a, b) => keeperScore(b) - keeperScore(a) || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
      return { keep: sorted[0]!, remove: sorted.slice(1) };
    });
}

/** משלים שדות חסרים ברשומה שנשארת מתוך הכפילויות שנמחקו. */
function mergeInto(keep: Row, removed: Row[]): Partial<Row> {
  const patch: Partial<Row> = {};
  for (const r of removed) {
    if (!keep.aliexpress_product_id && !patch.aliexpress_product_id && r.aliexpress_product_id) patch.aliexpress_product_id = r.aliexpress_product_id;
    if (!keep.image_url && !patch.image_url && r.image_url) patch.image_url = r.image_url;
    if (keep.price === null && patch.price === undefined && r.price !== null) patch.price = r.price;
    if (keep.rating === null && patch.rating === undefined && r.rating !== null) patch.rating = r.rating;
    if (!(keep.colors?.length) && !patch.colors && r.colors?.length) patch.colors = r.colors;
  }
  return patch;
}

/* ------------------------------ עזרים משותפים ------------------------------ */

async function affiliateLinks(api: Api, ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const chunk of chunks(ids, LINK_CHUNK)) {
    const json = await api.call("aliexpress.affiliate.link.generate", {
      tracking_id: api.trackingId,
      promotion_link_type: "0",
      source_values: chunk.map(detailUrl).join(","),
    });
    for (const [id, link] of parsePromotionLinks(json)) out.set(id, link);
  }
  return out;
}

type Detail = Omit<ImportedProduct, "affiliateLink"> & { detailUrl: string };

/** מוצר "זמין" = חזר מה-API עם מחיר תקין. */
async function fetchDetails(api: Api, ids: string[]): Promise<Map<string, Detail>> {
  const json = await api.call("aliexpress.affiliate.productdetail.get", { ...api.common, product_ids: ids.join(",") });
  const found = new Map<string, Detail>();
  for (const p of parseProductDetails(json)) {
    if (ids.includes(p.aliexpressProductId) && p.price !== null && p.price > 0) found.set(p.aliexpressProductId, p);
  }
  return found;
}

/* ------------------------------ סנכרון וניקוי ------------------------------ */

export interface CleanupSummary {
  /** כמה מוצרים נבדקו מול AliExpress */
  checked: number;
  duplicatesRemoved: number;
  unavailableRemoved: number;
  activeUpdated: number;
  reactivated: number;
  colorsFilled: number;
  /** מוצרים שאי אפשר לאמת (אין מזהה AliExpress וגם לא ניתן לחלץ אותו מהקישור) */
  unverified: number;
  /** מוצרים שהבדיקה שלהם נכשלה זמנית ולכן לא נגענו בהם */
  failedChecks: number;
  mode: "hide" | "delete";
  /** הפעולה נעצרה מוקדם בגלל מגבלת זמן. ניתן להריץ שוב להמשך. */
  partial: boolean;
  remaining: number;
  /** סיבה שבגללה לא הוסרו מוצרים (הגנה מפני תקלה בצד AliExpress) */
  removalSkipped: string | null;
}

export async function runCleanup(
  db: Db,
  api: Api,
  opts: { budgetMs?: number; now?: () => number } = {},
): Promise<CleanupSummary> {
  const now = opts.now ?? Date.now;
  const deadline = now() + (opts.budgetMs ?? 100_000);
  const extras = await hasExtraColumns(db);
  const isoNow = new Date(now()).toISOString();
  const summary: CleanupSummary = {
    checked: 0, duplicatesRemoved: 0, unavailableRemoved: 0, activeUpdated: 0, reactivated: 0, colorsFilled: 0,
    unverified: 0, failedChecks: 0, mode: extras ? "hide" : "delete", partial: false, remaining: 0, removalSkipped: null,
  };

  let rows = await fetchRows(db, extras);

  // 1. כפילויות: מוחקים את העודפות ומשלימים את הרשומה שנשארת
  for (const { keep, remove } of findDuplicateGroups(rows)) {
    const ids = remove.map((r) => r.id);
    const { data, error } = await db.from("products").delete().in("id", ids).select("id");
    if (error) throw new MaintenanceError("DB_ERROR");
    if (!data.length) throw new MaintenanceError("DB_BLOCKED");
    summary.duplicatesRemoved += data.length;
    const gone = new Set<string>(data.map((d: { id: string }) => d.id));
    const patch = mergeInto(keep, remove.filter((r) => gone.has(r.id)));
    if (Object.keys(patch).length) {
      const { error: patchError } = await db.from("products").update(patch).eq("id", keep.id);
      if (!patchError) Object.assign(keep, patch);
    }
    rows = rows.filter((r) => !gone.has(r.id));
  }

  // 2. בדיקת זמינות ועדכון מחיר/קישור, במקבצים של 20
  const targets = rows.flatMap((row) => {
    const pid = row.aliexpress_product_id ?? extractProductId(row.affiliate_link);
    return pid ? [{ row, pid }] : [];
  });
  summary.unverified = rows.length - targets.length;

  const unavailable: Row[] = [];
  let presentTotal = 0;

  for (const [index, chunk] of chunks(targets, DETAIL_CHUNK).entries()) {
    if (deadline - now() < 15_000) {
      summary.partial = true;
      summary.remaining = targets.length - index * DETAIL_CHUNK;
      break;
    }
    const ids = [...new Set(chunk.map((t) => t.pid))];
    let present = new Map<string, Detail>();
    const missing = new Set<string>();
    try {
      present = await fetchDetails(api, ids);
      for (const id of ids) if (!present.has(id)) missing.add(id);
    } catch (error) {
      if (error instanceof AliExpressError && error.code === "PROVIDER_AUTH") throw error;
      if (error instanceof AliExpressError && error.code === "NOT_FOUND") ids.forEach((id) => missing.add(id));
      else { summary.failedChecks += chunk.length; continue; }
    }
    // תשובה ריקה לבקשה מרוכזת יכולה להיות תקלה רגעית: מאמתים כל מוצר בנפרד לפני שמסמנים אותו כלא זמין
    if (ids.length > 1 && present.size === 0) {
      for (const id of [...missing]) {
        try {
          const single = await fetchDetails(api, [id]);
          const d = single.get(id);
          if (d) { present.set(id, d); missing.delete(id); }
        } catch (error) {
          if (error instanceof AliExpressError && error.code === "PROVIDER_AUTH") throw error;
          if (!(error instanceof AliExpressError && error.code === "NOT_FOUND")) {
            missing.delete(id);
            summary.failedChecks += chunk.filter((t) => t.pid === id).length;
          }
        }
      }
    }

    summary.checked += chunk.filter((t) => present.has(t.pid) || missing.has(t.pid)).length;
    presentTotal += chunk.filter((t) => present.has(t.pid)).length;
    for (const t of chunk) if (missing.has(t.pid)) unavailable.push(t.row);

    let links = new Map<string, string>();
    if (present.size) {
      try { links = await affiliateLinks(api, [...present.keys()]); }
      catch (error) {
        if (error instanceof AliExpressError && error.code === "PROVIDER_AUTH") throw error;
        console.error("AliExpress link generation failed", error instanceof AliExpressError ? error.code : "UNKNOWN");
      }
    }

    const updates = chunk.flatMap((t) => {
      const d = present.get(t.pid);
      if (!d) return [];
      const patch: Record<string, unknown> = {};
      const priceChanged = t.row.price === null || Math.abs(t.row.price - (d.price ?? 0)) > 0.005;
      const originalChanged = (t.row.original_price ?? null) !== d.originalPrice;
      const link = links.get(t.pid);
      const linkChanged = !!link && link !== t.row.affiliate_link;
      if (priceChanged || originalChanged) { patch.price = d.price; patch.original_price = d.originalPrice; }
      if (linkChanged) patch.affiliate_link = link;
      if (!t.row.aliexpress_product_id && !rows.some((r) => r.id !== t.row.id && r.aliexpress_product_id === t.pid)) patch.aliexpress_product_id = t.pid;
      const changedCore = priceChanged || originalChanged || linkChanged;
      let reactivate = false;
      if (extras && t.row.is_active === false) { patch.is_active = true; reactivate = true; }
      let colorsFilled = false;
      if (!(t.row.colors?.length)) {
        const colors = mergeColors([], d.colorVariants, t.row.title, t.row.original_title);
        if (colors.length) { patch.colors = colors; colorsFilled = true; }
      }
      if (extras && d.colorVariants.length && JSON.stringify(d.colorVariants) !== JSON.stringify(t.row.color_variants ?? [])) patch.color_variants = d.colorVariants;
      if (!Object.keys(patch).length) return [];
      if (extras) patch.last_checked_at = isoNow;
      return [{ id: t.row.id, patch, changedCore, reactivate, colorsFilled }];
    });

    await mapPool(updates, 5, async (u) => {
      const { error } = await db.from("products").update(u.patch).eq("id", u.id);
      if (error) { summary.failedChecks++; return; }
      if (u.changedCore) summary.activeUpdated++;
      if (u.reactivate) summary.reactivated++;
      if (u.colorsFilled) summary.colorsFilled++;
    });
  }

  // 3. הסרה/הסתרה. הגנה: אם נראה שכמעט הכול "לא זמין", זו כנראה תקלה ולא מצב אמיתי
  const toRemove = unavailable.filter((r) => r.is_active !== false || !extras);
  const systemic = (summary.checked >= 10 && presentTotal === 0) || (summary.checked >= 20 && unavailable.length / summary.checked > 0.6);
  if (systemic) {
    summary.removalSkipped = "כמעט כל המוצרים נראו לא זמינים, ולכן לא הוסר דבר. בדקו את מפתחות ה-API ואת הרשאות Affiliates ונסו שוב.";
  } else if (toRemove.length) {
    const ids = toRemove.map((r) => r.id);
    for (const part of chunks(ids, 100)) {
      const query = extras
        ? db.from("products").update({ is_active: false, last_checked_at: isoNow }).in("id", part)
        : db.from("products").delete().in("id", part);
      const { data, error } = await query.select("id");
      if (error) throw new MaintenanceError("DB_ERROR");
      if (!data.length) throw new MaintenanceError("DB_BLOCKED");
      summary.unavailableRemoved += data.length;
    }
  }
  return summary;
}

/* ------------------------------ ייבוא לקטגוריות ריקות ------------------------------ */

export const MIN_RATING = 4.5;
export const MIN_ORDERS = 50;
const PER_QUERY_TARGET = 20;
const MAX_PAGES = 3;

interface ImportQuery {
  keywords: string;
  category: string;
  subcategory: string;
  /** תווית תת-הקטגוריה בעברית, משמשת לכותרת חלופית ולסיכום */
  label: string;
  /** חוקים לדיוק התת-קטגוריה לפי מילים בכותרת. הראשון שמתאים זוכה. */
  rules?: Array<{ test: RegExp; category: string; subcategory: string; label: string }>;
}

const q = (keywords: string, category: string, subcategory: string, label: string, rules?: ImportQuery["rules"]): ImportQuery => ({ keywords, category, subcategory, label, rules });

// ארבע השאילתות הראשונות בכל חיה הן אלה שהוגדרו במקור; אחריהן שאילתות הרחבה לכיסוי של מאות מוצרים.
export const IMPORT_PLAN: Record<EmptyPet, { petLabel: string; queries: ImportQuery[] }> = {
  birds: {
    petLabel: "תוכים",
    queries: [
      q("parrot toys", "toys", "chew", "צעצועים", [
        { test: /swing|ladder|climb|rope|bridge|נדנד|סולם|טיפוס|חבל/i, category: "toys", subcategory: "swings", label: "צעצועים" },
        { test: /puzzle|foraging|interactive|treat|חידה|חשיבה|אינטראקטיב|הזנה/i, category: "toys", subcategory: "interactive", label: "צעצועים" },
      ]),
      q("bird cage accessories", "homes", "cage-accessories", "אביזרים לכלוב"),
      q("bird feeder water dispenser", "food", "bowls", "כלי אוכל ושתייה", [
        { test: /water|drink|dispenser|bottle|שתי|מים|בקבוק|מתקן שתייה/i, category: "food", subcategory: "water", label: "כלי אוכל ושתייה" },
      ]),
      q("parrot perch stand", "homes", "perches", "מעמדים"),
      q("bird toys", "toys", "chew", "צעצועים"),
      q("parrot swing", "toys", "swings", "צעצועים"),
      q("parrot foraging toy", "toys", "interactive", "צעצועים"),
      q("parakeet toys", "toys", "chew", "צעצועים"),
      q("bird cage perch", "homes", "perches", "מעמדים"),
      q("bird cage cover", "homes", "cage-accessories", "אביזרים לכלוב"),
      q("bird feeder", "food", "bowls", "כלי אוכל ושתייה"),
      q("bird water bottle", "food", "water", "כלי אוכל ושתייה"),
      q("bird bath", "accessories", "hygiene", "היגיינה"),
      q("bird travel carrier", "travel", "carriers", "מנשאים"),
    ],
  },
  rodents: {
    petLabel: "מכרסמים",
    queries: [
      q("hamster wheel toy", "toys", "wheels", "צעצועים וגלגלי ריצה"),
      q("rabbit hay feeder", "food", "bowls", "כלי אוכל ושתייה"),
      q("guinea pig hideout bed", "homes", "indoor", "בתים ומסתורים"),
      q("small animal water bottle", "food", "water", "כלי אוכל ושתייה"),
      q("hamster cage", "homes", "cages", "כלובים"),
      q("hamster hideout house", "homes", "indoor", "בתים ומסתורים"),
      q("hamster chew toys", "toys", "chew", "צעצועי לעיסה"),
      q("rabbit toys", "toys", "chew", "צעצועי לעיסה"),
      q("guinea pig toys", "toys", "chew", "צעצועי לעיסה"),
      q("hamster tunnel toy", "toys", "wheels", "צעצועים וגלגלי ריצה"),
      q("small animal exercise ball", "toys", "wheels", "צעצועים וגלגלי ריצה"),
      q("hamster food bowl", "food", "bowls", "כלי אוכל ושתייה"),
      q("rabbit water bottle", "food", "water", "כלי אוכל ושתייה"),
      q("hamster sand bath", "accessories", "hygiene", "היגיינה"),
      q("hamster bedding mat", "beds", "mats", "מזרנים"),
      q("small pet carrier", "travel", "carriers", "מנשאים"),
    ],
  },
  fish: {
    petLabel: "דגים",
    queries: [
      q("aquarium decoration", "aquarium", "decor", "דקורציה לאקווריום"),
      q("fish tank filter", "aquarium", "filters", "פילטרים ומשאבות"),
      q("aquarium LED light", "aquarium", "lighting", "תאורה"),
      q("fish feeder automatic", "aquarium", "feeding", "האכלה"),
      q("aquarium artificial plants", "aquarium", "decor", "דקורציה לאקווריום"),
      q("aquarium rock cave ornament", "aquarium", "decor", "דקורציה לאקווריום"),
      q("aquarium background", "aquarium", "decor", "דקורציה לאקווריום"),
      q("betta fish tank accessories", "aquarium", "decor", "דקורציה לאקווריום"),
      q("aquarium air pump", "aquarium", "filters", "פילטרים ומשאבות"),
      q("aquarium sponge filter", "aquarium", "filters", "פילטרים ומשאבות"),
      q("aquarium gravel cleaner siphon", "aquarium", "filters", "פילטרים ומשאבות"),
      q("aquarium heater", "aquarium", "lighting", "תאורה וחימום"),
      q("fish tank thermometer", "aquarium", "lighting", "תאורה וחימום"),
      q("aquarium clip light", "aquarium", "lighting", "תאורה"),
      q("fish feeding ring", "aquarium", "feeding", "האכלה"),
    ],
  },
};

const SPAM_PHRASES = /\b(hot sale|free shipping|new arrival|best seller|top quality|high quality|factory price|drop ?shipping|wholesale)\b/gi;
const SPAM_TOKENS = new Set(["new", "hot", "2023", "2024", "2025", "2026", "חדש", "מבצע", "חם", "הנמכר"]);

/** כותרת נקייה: בלי HTML, אמוג'י, מילות ספאם וחזרות; עד ~80 תווים בגבול מילה. */
export function cleanTitle(raw: string): string {
  const text = raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(SPAM_PHRASES, " ")
    .replace(/[^\p{L}\p{N}\s.,\-–/()+%'"]/gu, " ")
    .split(/\s+/)
    .filter((w) => w && !SPAM_TOKENS.has(w.toLowerCase()))
    .join(" ")
    .replace(/([.,\-–])\1+/g, "$1")
    .replace(/^[\s.,\-–/]+|[\s.,\-–/]+$/g, "");
  if (text.length <= 80) return text;
  const cut = text.slice(0, 80);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), 40)).replace(/[\s.,\-–/]+$/g, "");
}

/** כותרת עברית: אם ה-API החזיר עברית, מנקים אותה. אחרת בונים כותרת בסיסית מתת-הקטגוריה (עם מזהה קצר לבידול). */
export function hebrewTitle(raw: string, label: string, petLabel: string): string {
  const cleaned = cleanTitle(raw);
  if (hasHebrew(cleaned)) return cleaned;
  const base = `${label} ל${petLabel}`;
  const hint = cleaned.split(" ").slice(0, 4).join(" ");
  return hint ? `${base} – ${hint}` : base;
}

export const passesQuality = (p: Pick<ImportedProduct, "rating" | "orders" | "price" | "imageUrl">, minPrice = 0) =>
  p.rating !== null && p.rating >= MIN_RATING &&
  p.orders !== null && p.orders >= MIN_ORDERS &&
  p.price !== null && p.price > 0 && p.price >= minPrice &&
  !!p.imageUrl;

export interface ImportSummary {
  pet: EmptyPet;
  found: number;
  lowQuality: number;
  duplicates: number;
  imported: number;
  bySubcategory: Record<string, number>;
  partial: boolean;
  failedQueries: number;
  /** אינדקס השאילתה שממנה צריך להמשיך בקריאה הבאה; null = הסתיים */
  nextQuery: number | null;
  totalQueries: number;
}

export async function runImport(
  db: Db,
  api: Api,
  pets: EmptyPet[],
  opts: { budgetMs?: number; now?: () => number; from?: number } = {},
): Promise<ImportSummary[]> {
  const now = opts.now ?? Date.now;
  const deadline = now() + (opts.budgetMs ?? 100_000);
  const extras = await hasExtraColumns(db);
  const isoNow = new Date(now()).toISOString();
  const existing = await fetchRows(db, extras);
  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  const seenLinks = new Set<string>();
  for (const r of existing) {
    for (const key of keysOf(r)) {
      if (key.startsWith("id:")) seenIds.add(key.slice(3));
      else if (key.startsWith("title:")) seenTitles.add(key.slice(6));
      else seenLinks.add(key);
    }
  }
  let language = "HE";
  const results: ImportSummary[] = [];

  for (const pet of pets) {
    const plan = IMPORT_PLAN[pet];
    const summary: ImportSummary = { pet, found: 0, lowQuality: 0, duplicates: 0, imported: 0, bySubcategory: {}, partial: false, failedQueries: 0, nextQuery: null, totalQueries: plan.queries.length };
    results.push(summary);

    for (const [queryIndex, query] of plan.queries.entries()) {
      if (queryIndex < (opts.from ?? 0)) continue;
      let accepted = 0;
      for (let page = 1; page <= MAX_PAGES && accepted < PER_QUERY_TARGET; page++) {
        if (deadline - now() < 12_000) { summary.partial = true; summary.nextQuery = queryIndex; break; }
        let found: ReturnType<typeof parseProductQuery>;
        try {
          const run = (lang: string) => api.call("aliexpress.affiliate.product.query", {
            ...api.common, target_language: lang, keywords: query.keywords, page_no: String(page), page_size: "50", sort: "LAST_VOLUME_DESC",
          });
          try {
            found = parseProductQuery(await run(language), 50);
          } catch (error) {
            // אם השפה העברית לא נתמכת בחשבון, חוזרים לאנגלית (כותרת עברית בסיסית תיווצר מהתת-קטגוריה)
            if (language === "HE" && error instanceof AliExpressError && error.code === "PROVIDER_ERROR") {
              language = "EN";
              found = parseProductQuery(await run(language), 50);
            } else throw error;
          }
        } catch (error) {
          if (error instanceof AliExpressError && error.code === "PROVIDER_AUTH") throw error;
          summary.failedQueries++;
          break;
        }
        if (!found.products.length) break;

        const picked: Array<{ product: (typeof found.products)[number]; title: string; category: string; subcategory: string; label: string }> = [];
        for (const product of found.products) {
          summary.found++;
          if (!passesQuality(product)) { summary.lowQuality++; continue; }
          const rule = query.rules?.find((r) => r.test.test(product.title));
          const target = rule ?? query;
          const title = hebrewTitle(product.title, target.label, plan.petLabel);
          const titleKey = normalizeTitle(title);
          if (seenIds.has(product.aliexpressProductId) || seenTitles.has(titleKey)) { summary.duplicates++; continue; }
          if (accepted + picked.length >= PER_QUERY_TARGET) break;
          seenIds.add(product.aliexpressProductId);
          seenTitles.add(titleKey);
          picked.push({ product, title, category: target.category, subcategory: target.subcategory, label: target.label });
        }
        if (!picked.length) continue;

        let links = new Map<string, string>();
        try { links = await affiliateLinks(api, picked.map((p) => p.product.aliexpressProductId)); }
        catch (error) {
          if (error instanceof AliExpressError && error.code === "PROVIDER_AUTH") throw error;
          summary.failedQueries++;
          continue;
        }

        const rows = picked.flatMap(({ product, title, category, subcategory }) => {
          const link = links.get(product.aliexpressProductId);
          if (!link || seenLinks.has(`link:${link}`)) return [];
          const colorVariants: ColorVariant[] = product.colorVariants;
          return [{
            aliexpress_product_id: product.aliexpressProductId,
            title,
            original_title: product.title,
            price: product.price,
            original_price: product.originalPrice,
            image_url: product.imageUrl,
            affiliate_link: link,
            rating: product.rating,
            category,
            subcategory,
            pet_types: [pet],
            colors: mergeColors([], colorVariants, product.title),
            ...inferAttributes(product.title, title),
            ...(extras ? { is_active: true, last_checked_at: isoNow, color_variants: colorVariants } : {}),
          }];
        });
        if (!rows.length) continue;
        const { data, error } = await db.from("products")
          .upsert(rows, { onConflict: "aliexpress_product_id", ignoreDuplicates: true })
          .select("id,subcategory,category");
        if (error) throw new MaintenanceError("DB_ERROR");
        if (!data.length) throw new MaintenanceError("DB_BLOCKED");
        accepted += data.length;
        summary.imported += data.length;
        for (const inserted of data as Array<{ category: string; subcategory: string }>) {
          const label = [query, ...(query.rules ?? [])].find((q) => q.category === inserted.category && q.subcategory === inserted.subcategory)?.label ?? query.label;
          summary.bySubcategory[label] = (summary.bySubcategory[label] ?? 0) + 1;
        }
      }
      if (summary.partial) break;
    }
  }
  return results;
}

/* ------------------------------ ייבוא ממוקד של מוצרים יקרים וחכמים ------------------------------ */

/** המחירים נשמרים בשקלים. הסף בלוח הניהול נקבע בדולרים, ולכן ממירים בשער קבוע ומשוער. */
export const USD_TO_ILS = 3.7;
export const DEFAULT_MIN_PRICE_USD = 40;

export interface PremiumTopic {
  id: string;
  label: string;
  pets: Array<"dogs" | "cats" | "fish" | "birds">;
  queries: Array<{ keywords: string; category: string; subcategory: string; label: string }>;
}

const PET_LABELS: Record<string, string> = { dogs: "כלבים", cats: "חתולים", fish: "דגים", birds: "תוכים" };

// הקטגוריות ותתי-הקטגוריות כאן חייבות להתאים ל-src/data/taxonomy.ts (נבדק ב-src/test/catalog.test.ts).
export const PREMIUM_TOPICS: PremiumTopic[] = [
  { id: "litter", label: "ארגזי חול אוטומטיים", pets: ["cats"], queries: [
    { keywords: "automatic self cleaning cat litter box", category: "accessories", subcategory: "hygiene", label: "ארגז חול אוטומטי" },
    { keywords: "smart cat litter box", category: "accessories", subcategory: "hygiene", label: "ארגז חול חכם" },
  ] },
  { id: "feeder", label: "מאכילים חכמים עם מצלמה", pets: ["cats", "dogs"], queries: [
    { keywords: "smart pet feeder with camera", category: "food", subcategory: "bowls", label: "מאכיל חכם עם מצלמה" },
    { keywords: "automatic dog cat feeder camera", category: "food", subcategory: "bowls", label: "מאכיל אוטומטי עם מצלמה" },
  ] },
  { id: "grooming", label: "שואבים וערכות טיפוח", pets: ["dogs", "cats"], queries: [
    { keywords: "pet grooming vacuum kit", category: "grooming", subcategory: "brushes", label: "ערכת טיפוח עם שואב" },
    { keywords: "dog grooming vacuum clipper", category: "grooming", subcategory: "care", label: "מכונת תספורת עם שואב" },
  ] },
  { id: "carriers", label: "עגלות ומנשאים", pets: ["dogs", "cats"], queries: [
    { keywords: "pet stroller", category: "travel", subcategory: "carriers", label: "עגלה לחיות מחמד" },
    { keywords: "cat carrier backpack", category: "travel", subcategory: "carriers", label: "תיק נשיאה" },
  ] },
  { id: "aquarium", label: "ציוד לאקווריום", pets: ["fish"], queries: [
    { keywords: "smart aquarium led light", category: "aquarium", subcategory: "lighting", label: "תאורה לאקווריום" },
    { keywords: "aquarium canister filter", category: "aquarium", subcategory: "filters", label: "פילטר לאקווריום" },
    { keywords: "automatic fish feeder", category: "aquarium", subcategory: "feeding", label: "מאכיל אוטומטי לדגים" },
  ] },
  { id: "bird-homes", label: "כלובים ומעמדים לתוכים", pets: ["birds"], queries: [
    { keywords: "large bird cage", category: "homes", subcategory: "cages", label: "כלוב גדול" },
    { keywords: "parrot stand", category: "homes", subcategory: "perches", label: "מעמד לתוכי" },
  ] },
  { id: "gps", label: "קולרי GPS וגדרות לכלבים", pets: ["dogs"], queries: [
    { keywords: "gps dog tracker collar", category: "travel", subcategory: "walking", label: "קולר GPS" },
    { keywords: "wireless dog fence", category: "travel", subcategory: "walking", label: "גדר אלחוטית" },
  ] },
];

export const PREMIUM_TOPIC_IDS = PREMIUM_TOPICS.map((t) => t.id);

export interface PremiumTopicSummary {
  id: string;
  label: string;
  found: number;
  lowQuality: number;
  belowMinPrice: number;
  duplicates: number;
  imported: number;
  bySubcategory: Record<string, number>;
}

export interface PremiumSummary {
  topics: PremiumTopicSummary[];
  minPriceUsd: number;
  partial: boolean;
  failedQueries: number;
  nextQuery: number | null;
  totalQueries: number;
}

export async function runPremiumImport(
  db: Db,
  api: Api,
  topicIds: string[],
  opts: { minPriceUsd?: number; budgetMs?: number; now?: () => number; from?: number } = {},
): Promise<PremiumSummary> {
  const now = opts.now ?? Date.now;
  const deadline = now() + (opts.budgetMs ?? 100_000);
  const minPriceUsd = opts.minPriceUsd ?? DEFAULT_MIN_PRICE_USD;
  const minPrice = minPriceUsd * USD_TO_ILS;
  const topics = PREMIUM_TOPICS.filter((t) => topicIds.includes(t.id));
  const flat = topics.flatMap((topic) => topic.queries.map((query) => ({ topic, query })));
  const summary: PremiumSummary = {
    topics: topics.map((t) => ({ id: t.id, label: t.label, found: 0, lowQuality: 0, belowMinPrice: 0, duplicates: 0, imported: 0, bySubcategory: {} })),
    minPriceUsd, partial: false, failedQueries: 0, nextQuery: null, totalQueries: flat.length,
  };
  const extras = await hasExtraColumns(db);
  const isoNow = new Date(now()).toISOString();
  const seenIds = new Set<string>();
  const seenTitles = new Set<string>();
  const seenLinks = new Set<string>();
  for (const r of await fetchRows(db, extras)) {
    for (const key of keysOf(r)) {
      if (key.startsWith("id:")) seenIds.add(key.slice(3));
      else if (key.startsWith("title:")) seenTitles.add(key.slice(6));
      else seenLinks.add(key);
    }
  }
  let language = "HE";

  for (const [index, { topic, query }] of flat.entries()) {
    if (index < (opts.from ?? 0)) continue;
    const stats = summary.topics.find((t) => t.id === topic.id)!;
    const petLabel = topic.pets.map((p) => PET_LABELS[p]).join(" ו");
    let accepted = 0;
    for (let page = 1; page <= MAX_PAGES && accepted < PER_QUERY_TARGET; page++) {
      if (deadline - now() < 12_000) { summary.partial = true; summary.nextQuery = index; return summary; }
      let found: ReturnType<typeof parseProductQuery>;
      try {
        const run = (lang: string) => api.call("aliexpress.affiliate.product.query", {
          ...api.common, target_language: lang, keywords: query.keywords, page_no: String(page), page_size: "50", sort: "LAST_VOLUME_DESC",
        });
        try {
          found = parseProductQuery(await run(language), 50);
        } catch (error) {
          if (language === "HE" && error instanceof AliExpressError && error.code === "PROVIDER_ERROR") {
            language = "EN";
            found = parseProductQuery(await run(language), 50);
          } else throw error;
        }
      } catch (error) {
        if (error instanceof AliExpressError && error.code === "PROVIDER_AUTH") throw error;
        summary.failedQueries++;
        break;
      }
      if (!found.products.length) break;

      const picked: Array<{ product: (typeof found.products)[number]; title: string }> = [];
      for (const product of found.products) {
        stats.found++;
        if (!passesQuality(product)) { stats.lowQuality++; continue; }
        if (!passesQuality(product, minPrice)) { stats.belowMinPrice++; continue; }
        const title = hebrewTitle(product.title, query.label, petLabel);
        const titleKey = normalizeTitle(title);
        if (seenIds.has(product.aliexpressProductId) || seenTitles.has(titleKey)) { stats.duplicates++; continue; }
        if (accepted + picked.length >= PER_QUERY_TARGET) break;
        seenIds.add(product.aliexpressProductId);
        seenTitles.add(titleKey);
        picked.push({ product, title });
      }
      if (!picked.length) continue;

      let links = new Map<string, string>();
      try { links = await affiliateLinks(api, picked.map((p) => p.product.aliexpressProductId)); }
      catch (error) {
        if (error instanceof AliExpressError && error.code === "PROVIDER_AUTH") throw error;
        summary.failedQueries++;
        continue;
      }
      const rows = picked.flatMap(({ product, title }) => {
        const link = links.get(product.aliexpressProductId);
        if (!link || seenLinks.has(`link:${link}`)) return [];
        const colorVariants: ColorVariant[] = product.colorVariants;
        return [{
          aliexpress_product_id: product.aliexpressProductId,
          title,
          original_title: product.title,
          price: product.price,
          original_price: product.originalPrice,
          image_url: product.imageUrl,
          affiliate_link: link,
          rating: product.rating,
          category: query.category,
          subcategory: query.subcategory,
          pet_types: topic.pets,
          colors: mergeColors([], colorVariants, product.title),
          ...inferAttributes(product.title, title),
          ...(extras ? { is_active: true, last_checked_at: isoNow, color_variants: colorVariants } : {}),
        }];
      });
      if (!rows.length) continue;
      const { data, error } = await db.from("products")
        .upsert(rows, { onConflict: "aliexpress_product_id", ignoreDuplicates: true })
        .select("id");
      if (error) throw new MaintenanceError("DB_ERROR");
      if (!data.length) throw new MaintenanceError("DB_BLOCKED");
      accepted += data.length;
      stats.imported += data.length;
      stats.bySubcategory[query.label] = (stats.bySubcategory[query.label] ?? 0) + data.length;
    }
  }
  return summary;
}

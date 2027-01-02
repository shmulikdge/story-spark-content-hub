// כפילויות: מפתחות מנורמלים לכפילות מדויקת, וקיבוץ מוצרים דומים לבדיקה ידנית. פונקציות טהורות, בלי רשת ובלי DB.

const TRACKING = /^(utm_.*|spm|scm|aff_.*|af|sk|src|ref|_trkparms|_trksid|campid|customid|mkevt|mkcid|mkrid|toolid|pvid|gclid|fbclid|albcp|albag|algo_.*|pdp_.*|gatewayAdapt|dp|tag|linkCode|th|psc)$/i;

/** כתובת קנונית: בלי פרמטרי מעקב, hash, www ו-/ בסוף. קישורי מוצר של AliExpress/eBay מצטמצמים למזהה. */
export function canonicalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, "");
  const ali = u.pathname.match(/\/item\/(\d{8,20})(?:\.html)?/);
  if (/aliexpress\./.test(host) && ali) return `aliexpress.com/item/${ali[1]}`;
  const ebay = u.pathname.match(/\/itm\/(?:[^/]+\/)?(\d{8,20})/);
  if (/ebay\./.test(host) && ebay) return `ebay.com/itm/${ebay[1]}`;
  const keep = [...u.searchParams.entries()].filter(([k]) => !TRACKING.test(k)).sort(([a], [b]) => a.localeCompare(b));
  const qs = keep.length ? `?${keep.map(([k, v]) => `${k}=${v}`).join("&")}` : "";
  return `${host}${u.pathname.replace(/\/+$/, "")}${qs}`;
}

/** כותרת מנורמלת להשוואה מדויקת: אותיות קטנות, בלי סימני פיסוק/ניקוד/אימוג'י, רווחים מאוחדים. */
export function normalizeTitleKey(t: string | null | undefined): string {
  return (t ?? "").toLowerCase().normalize("NFKD").replace(/[\u0591-\u05c7\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim().replace(/\s+/g, " ");
}

export interface DedupeRow {
  id: string;
  title: string;
  source: string;
  isActive?: boolean;
  /** מזהים חיצוניים בחנויות: { store, id } (מהמוצר עצמו ומההצעות). */
  externalIds: { store: string; id: string }[];
  urls: string[];
}

export type DuplicateReason = "external_id" | "url" | "title";
export interface ExactKey { reason: DuplicateReason; key: string }

/** כותרת קצרה/כללית מדי ("Dog toy") אינה מספיקה כדי לקבוע כפילות. */
const titleUsable = (k: string) => k.length >= 16 && k.split(" ").length >= 3;

export function exactKeys(r: Pick<DedupeRow, "title" | "externalIds" | "urls">): ExactKey[] {
  const out: ExactKey[] = [];
  for (const e of r.externalIds) if (e.id) out.push({ reason: "external_id", key: `${e.store}:${e.id.toLowerCase()}` });
  for (const u of r.urls) { const c = canonicalUrl(u); if (c) out.push({ reason: "url", key: c }); }
  const t = normalizeTitleKey(r.title);
  if (titleUsable(t)) out.push({ reason: "title", key: t });
  return out;
}

/** האם מועמד (לפני שמירה/ייבוא) זהה למוצר קיים. מחזיר את הסיבה הראשונה שנמצאה. */
export function findExactDuplicate<T extends DedupeRow>(candidate: Pick<DedupeRow, "id" | "title" | "externalIds" | "urls">, existing: T[]): { row: T; reason: DuplicateReason } | null {
  const mine = exactKeys(candidate);
  if (!mine.length) return null;
  for (const reason of ["external_id", "url", "title"] as const) {
    const set = new Set(mine.filter((k) => k.reason === reason).map((k) => k.key));
    if (!set.size) continue;
    for (const row of existing) {
      if (row.id === candidate.id) continue;
      if (exactKeys(row).some((k) => k.reason === reason && set.has(k.key))) return { row, reason };
    }
  }
  return null;
}

export interface ExactGroup<T> { ids: string[]; rows: T[]; reasons: DuplicateReason[] }

/** קבוצות כפילות מדויקת בקטלוג הקיים (קשירה טרנזיטיבית). */
export function exactDuplicateGroups<T extends DedupeRow>(rows: T[]): ExactGroup<T>[] {
  const parent = new Map<string, string>(rows.map((r) => [r.id, r.id]));
  const find = (x: string): string => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x)!)!); x = parent.get(x)!; } return x; };
  const byKey = new Map<string, { id: string; reason: DuplicateReason }[]>();
  for (const r of rows) for (const k of exactKeys(r)) {
    const kk = `${k.reason}|${k.key}`;
    byKey.set(kk, [...(byKey.get(kk) ?? []), { id: r.id, reason: k.reason }]);
  }
  const reasonsOf = new Map<string, Set<DuplicateReason>>();
  for (const [, list] of byKey) {
    const ids = [...new Set(list.map((l) => l.id))];
    if (ids.length < 2) continue;
    for (const id of ids.slice(1)) parent.set(find(id), find(ids[0]!));
    for (const id of ids) reasonsOf.set(id, (reasonsOf.get(id) ?? new Set()).add(list[0]!.reason));
  }
  const groups = new Map<string, T[]>();
  for (const r of rows) if (reasonsOf.has(r.id)) groups.set(find(r.id), [...(groups.get(find(r.id)) ?? []), r]);
  return [...groups.values()].filter((g) => g.length > 1).map((g) => ({
    ids: g.map((r) => r.id), rows: g,
    reasons: [...new Set(g.flatMap((r) => [...(reasonsOf.get(r.id) ?? [])]))],
  }));
}

/** איזה מוצר לשמור מתוך קבוצה: פעיל, עם יותר הצעות/תמונות, ואז הישן ביותר. */
export function pickKeeper<T extends { id: string; isActive?: boolean; createdAt?: string; score?: number }>(rows: T[]): T {
  return [...rows].sort((a, b) => Number(b.isActive ?? false) - Number(a.isActive ?? false) || (b.score ?? 0) - (a.score ?? 0) || (a.createdAt ?? "").localeCompare(b.createdAt ?? ""))[0]!;
}

// ---------- מוצרים דומים (לבדיקה ידנית בלבד, בלי מחיקה אוטומטית) ----------

const STOP = new Set(["for", "the", "and", "with", "pet", "pets", "dog", "dogs", "cat", "cats", "new", "hot", "set", "pcs", "piece", "of", "in", "to", "a", "an", "&", "size", "color", "colour",
  "של", "עם", "ל", "את", "או", "גם", "לכלב", "לחתול", "לכלבים", "לחתולים", "חיות", "מחמד", "חיית", "בעלי", "חיים", "צבע", "גודל", "יחידות", "סט"]);
const COLOR = new Set(["black", "white", "red", "blue", "green", "pink", "gray", "grey", "brown", "yellow", "purple", "orange", "beige", "khaki",
  "שחור", "לבן", "אדום", "כחול", "ירוק", "ורוד", "אפור", "חום", "צהוב", "סגול", "כתום", "בז'"]);

/** סוג מוצר (דו-לשוני). שני מוצרים מאותו סוג בקטגוריה ובמחיר דומה הם מועמדים גם בלי חפיפת מילים גבוהה. */
const TYPES: [string, RegExp][] = [
  ["brush", /brush|מברשת|מברשות/i], ["comb", /\bcombs?\b|מסרק/i], ["leash", /leash|lead\b|רצועה|רצועות/i], ["harness", /harness|רתמה|רתמות/i],
  ["collar", /collar|קולר/i], ["bowl", /bowl|feeder|dish|קערה|מזין|מאכילה/i], ["fountain", /fountain|dispenser|מזרקה|מתקן מים/i],
  ["bed", /\bbeds?\b|mat\b|cushion|מיטה|מיטות|מזרן|כרית/i], ["blanket", /blanket|שמיכה/i], ["toy", /\btoys?\b|צעצוע|צעצועים/i], ["carrier", /carrier|backpack|תיק נשיאה|מנשא/i],
  ["cage", /\bcage|crate|playpen|kennel|כלוב|מחסה|גדר/i], ["clipper", /clipper|trimmer|גוזז|מכונת גילוח/i], ["towel", /towel|מגבת/i], ["bag", /poop|waste bag|שקיות/i],
  ["pad", /pee pad|training pad|פד|פדים/i], ["seatcover", /seat cover|hammock|כיסוי מושב/i],
];
export const productType = (t: string): string | null => TYPES.find(([, re]) => re.test(t))?.[0] ?? null;

export function similarityTokens(...titles: (string | null | undefined)[]): Set<string> {
  const out = new Set<string>();
  for (const w of normalizeTitleKey(titles.filter(Boolean).join(" ")).split(" ")) {
    if (w.length < 2 || /^\d+$/.test(w) || STOP.has(w) || COLOR.has(w)) continue;
    if (/^\d+(cm|mm|kg|g|l|ml|m|pcs|pc|x\d+)?$/.test(w)) continue; // מידות/כמויות הן וריאציה, לא זהות
    out.add(w);
  }
  return out;
}

export const jaccard = (a: Set<string>, b: Set<string>): number => {
  if (!a.size || !b.size) return 0;
  let i = 0;
  for (const w of a) if (b.has(w)) i++;
  return i / (a.size + b.size - i);
};

export interface SimilarRow {
  id: string;
  title: string;
  originalTitle?: string | null;
  category: string;
  subcategory: string;
  price: number | null;
}
export const PRICE_ABS_ILS = 25;
export const PRICE_REL = 0.15;
export const priceClose = (a: number | null, b: number | null): boolean => {
  if (a === null || b === null) return false;
  const d = Math.abs(a - b);
  return d <= PRICE_ABS_ILS || d / Math.max(a, b) <= PRICE_REL;
};

export const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** ציון דמיון בין שני מוצרים באותה קטגוריה ראשית; null = לא דומים. */
export function similarityScore(a: SimilarRow, b: SimilarRow): { score: number; sameType: boolean; priceClose: boolean } | null {
  if (a.category !== b.category || a.subcategory !== b.subcategory) return null;
  const ta = similarityTokens(a.title, a.originalTitle), tb = similarityTokens(b.title, b.originalTitle);
  const j = jaccard(ta, tb);
  const typeA = productType(`${a.title} ${a.originalTitle ?? ""}`), typeB = productType(`${b.title} ${b.originalTitle ?? ""}`);
  const sameType = !!typeA && typeA === typeB;
  const close = priceClose(a.price, b.price);
  const similar = j >= 0.5 || (j >= 0.25 && sameType && close) || (sameType && close && j >= 0.18 && Math.min(ta.size, tb.size) <= 4);
  return similar ? { score: Math.round((j * 0.7 + (sameType ? 0.15 : 0) + (close ? 0.15 : 0)) * 100) / 100, sameType, priceClose: close } : null;
}

export interface SimilarCluster<T> { rows: T[]; score: number; reason: string }

/** אשכולות דמיון. זוגות ב-ignored (מפתח pairKey) לא יוצרים קשר. רק אשכולות של 2+ מוצרים. */
export function similarClusters<T extends SimilarRow>(rows: T[], ignored: Set<string> = new Set()): SimilarCluster<T>[] {
  const parent = new Map<string, string>(rows.map((r) => [r.id, r.id]));
  const find = (x: string): string => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x)!)!); x = parent.get(x)!; } return x; };
  const scores = new Map<string, number[]>();
  const flags = new Map<string, { sameType: boolean; close: boolean }>();
  const blocks = new Map<string, T[]>();
  for (const r of rows) blocks.set(`${r.category}/${r.subcategory}`, [...(blocks.get(`${r.category}/${r.subcategory}`) ?? []), r]);
  for (const block of blocks.values()) {
    for (let i = 0; i < block.length; i++) for (let j = i + 1; j < block.length; j++) {
      const a = block[i]!, b = block[j]!;
      if (ignored.has(pairKey(a.id, b.id))) continue;
      const s = similarityScore(a, b);
      if (!s) continue;
      parent.set(find(a.id), find(b.id));
      const root = find(a.id);
      scores.set(root, [...(scores.get(root) ?? []), s.score]);
      flags.set(root, { sameType: (flags.get(root)?.sameType ?? false) || s.sameType, close: (flags.get(root)?.close ?? false) || s.priceClose });
    }
  }
  const groups = new Map<string, T[]>();
  for (const r of rows) groups.set(find(r.id), [...(groups.get(find(r.id)) ?? []), r]);
  // ציונים נצברו לפני איחודי-שורש מאוחרים; מחשבים מחדש לפי השורש הסופי
  return [...groups.values()].filter((g) => g.length > 1).map((g) => {
    let best = 0, sameType = false, close = false;
    for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
      const s = similarityScore(g[i]!, g[j]!);
      if (s && !ignored.has(pairKey(g[i]!.id, g[j]!.id))) { best = Math.max(best, s.score); sameType ||= s.sameType; close ||= s.priceClose; }
    }
    return { rows: g, score: best, reason: [sameType && "אותו סוג מוצר", close && "טווח מחיר קרוב", "כותרות דומות"].filter(Boolean).join(" · ") };
  }).sort((a, b) => b.score - a.score || b.rows.length - a.rows.length);
}

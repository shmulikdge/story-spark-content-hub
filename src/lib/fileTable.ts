import { parseCsv } from "@/lib/catalogIo";

/** כל פורמט קובץ שמייבאים אליו מומר לטבלה אחת: שורה ראשונה = כותרות. */
export const MAX_IMPORT_BYTES = 10_000_000;
export const ACCEPT = ".csv,.tsv,.txt,.xlsx,.xls,.json,.xml";

/** מזהה מפריד (פסיק / טאב / נקודה-פסיק / pipe) לפי שורת הכותרת מחוץ למרכאות. */
export function detectDelimiter(text: string): string {
  const first = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  let q = false;
  const count: Record<string, number> = { ",": 0, "\t": 0, ";": 0, "|": 0 };
  for (const ch of first) {
    if (ch === '"') q = !q;
    else if (!q && ch in count) count[ch]++;
  }
  return Object.entries(count).sort((a, b) => b[1] - a[1])[0]![1] > 0 ? Object.entries(count).sort((a, b) => b[1] - a[1])[0]![0] : ",";
}

export const delimitedToTable = (text: string) => parseCsv(text, detectDelimiter(text));

const scalar = (v: unknown): string => {
  if (v === null || v === undefined) return "";
  if (Array.isArray(v)) return v.length ? scalar(v[0]) : "";
  if (typeof v === "object") return "";
  return String(v);
};

/** משטח אובייקט מקונן לשדות עם נקודה ("price.value"), עד עומק 3. */
function flatten(o: unknown, prefix = "", depth = 0, out: Record<string, string> = {}): Record<string, string> {
  if (Array.isArray(o)) {
    const first = o[0];
    if (first && typeof first === "object" && depth < 3) flatten(first, prefix, depth + 1, out);
    else if (prefix) out[prefix] = scalar(o);
  } else if (o && typeof o === "object") {
    for (const [k, v] of Object.entries(o as Record<string, unknown>)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === "object" && depth < 3) flatten(v, key, depth + 1, out);
      else out[key] = scalar(v);
    }
  } else if (prefix) out[prefix] = scalar(o);
  return out;
}

function toTable(records: Record<string, string>[]): string[][] {
  const headers: string[] = [];
  for (const r of records) for (const k of Object.keys(r)) if (!headers.includes(k)) headers.push(k);
  return [headers, ...records.map((r) => headers.map((h) => r[h] ?? ""))];
}

/** JSON: מערך אובייקטים, או אובייקט שמכיל מערך (products / items / data / results / itemSummaries ...). */
export function jsonToTable(text: string): string[][] {
  const data: unknown = JSON.parse(text.replace(/^\uFEFF/, ""));
  let list: unknown = data;
  if (!Array.isArray(list) && list && typeof list === "object") {
    const arr = Object.values(list as Record<string, unknown>).find((v) => Array.isArray(v) && v.length && typeof v[0] === "object");
    list = arr;
  }
  if (!Array.isArray(list)) return [];
  return toTable(list.filter((x) => x && typeof x === "object").map((x) => flatten(x)));
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (s: string) =>
  s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) =>
      e[0] === "#" ? String.fromCodePoint(e[1]!.toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENTITIES[e.toLowerCase()] ?? _)
    .trim();

/** XML / RSS / Google Shopping feed: האלמנט החוזר הנפוץ ביותר הוא רשומה, ילדיו הם העמודות (בלי קידומת g:). */
export function xmlToTable(text: string): string[][] {
  const counts = new Map<string, number>();
  for (const m of text.matchAll(/<([A-Za-z_][\w:.-]*)[\s>]/g)) counts.set(m[1]!, (counts.get(m[1]!) ?? 0) + 1);
  const preferred = ["item", "entry", "product", "offer", "listing", "Item", "Product", "row"];
  const tag = preferred.find((t) => (counts.get(t) ?? 0) > 0) ?? [...counts.entries()].filter(([, c]) => c > 1).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!tag) return [];
  const records: Record<string, string>[] = [];
  const block = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "g");
  for (const m of text.matchAll(block)) {
    const rec: Record<string, string> = {};
    for (const c of m[1]!.matchAll(/<([A-Za-z_][\w:.-]*)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)) {
      const key = c[1]!.replace(/^[A-Za-z]+:/, "");
      const val = decode(c[2]!);
      if (!(key in rec) && !/<[A-Za-z]/.test(val)) rec[key] = val;
    }
    if (Object.keys(rec).length) records.push(rec);
    if (records.length >= 20000) break;
  }
  return toTable(records);
}

/** קורא קובץ שהמשתמש בחר ומחזיר טבלה. אקסל נטען רק בעת הצורך. */
export async function fileToTable(file: File): Promise<string[][]> {
  if (file.size > MAX_IMPORT_BYTES) throw new Error("הקובץ גדול מדי (עד 10MB)");
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  if (ext === "xlsx" || ext === "xls") {
    const XLSX = await import("xlsx");
    const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const sheet = wb.Sheets[wb.SheetNames[0] ?? ""];
    if (!sheet) return [];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: false, defval: "" });
    return rows.map((r) => r.map((c) => String(c ?? ""))).filter((r) => r.some((c) => c.trim()));
  }
  const text = await file.text();
  if (ext === "json") return jsonToTable(text);
  if (ext === "xml" || /^\s*<\?xml|^\s*<rss/i.test(text)) return xmlToTable(text);
  return delimitedToTable(text);
}

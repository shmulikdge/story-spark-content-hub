/** עיבוד טקסט מאמרים: הדבקה חכמה (Markdown/טקסט מעוצב) לפסקאות, ופירוק גוף פסקה לבלוקים לתצוגה. */
import type { ArticleSection } from "@/lib/content";

export type Block =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] };

const BULLET = /^\s*(?:[-*•–]|\u2022)\s+(.*)$/;
const ORDERED = /^\s*\d{1,2}[.)]\s+(.*)$/;
const splitRow = (l: string) => l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
const isSepRow = (l: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const isTableLine = (l: string) => l.includes("|") && splitRow(l).length >= 2;

/** גוף פסקה -> בלוקים. טקסט רגיל (בלי רשימות/טבלאות) נשאר פסקאות, כמו שהיה. */
export function parseBlocks(body: string): Block[] {
  const lines = (body ?? "").replace(/\r\n?/g, "\n").split("\n");
  const out: Block[] = [];
  let para: string[] = [];
  const flush = () => { if (para.length) { out.push({ type: "p", text: para.join("\n") }); para = []; } };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (!line.trim()) { flush(); continue; }
    if (isTableLine(line) && isSepRow(lines[i + 1] ?? "")) {
      flush();
      const head = splitRow(line);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && isTableLine(lines[i] ?? "")) { rows.push(splitRow(lines[i] ?? "")); i++; }
      i--;
      out.push({ type: "table", head, rows });
      continue;
    }
    const b = BULLET.exec(line); const o = ORDERED.exec(line);
    if (b || o) {
      flush();
      const type = b ? "ul" : "ol";
      const items: string[] = [];
      while (i < lines.length) {
        const m = (type === "ul" ? BULLET : ORDERED).exec(lines[i] ?? "");
        if (!m) break;
        items.push((m[1] ?? "").trim()); i++;
      }
      i--;
      out.push(type === "ul" ? { type: "ul", items } : { type: "ol", items });
      continue;
    }
    para.push(line);
  }
  flush();
  return out;
}

const stripInline = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/\[([^\]]+)\]\((?:[^)]+)\)/g, "$1").trim();
const emptySection = (headingHe: string): ArticleSection => ({ heading: "", headingHe, body: "", bodyHe: "" });

/**
 * הדבקה חכמה: כותרות (#, ##, ###, או שורה ב-** ** / שורה קצרה שמסתיימת ב-:) פותחות פסקה חדשה.
 * רשימות וטבלאות נשמרות בגוף כ-Markdown פשוט. כותרת ראשית (#) בלבד, אם יש כזו, מוחזרת כ-title.
 */
export function pasteToSections(text: string): { title?: string; sections: ArticleSection[] } {
  const lines = (text ?? "").replace(/\r\n?/g, "\n").split("\n");
  const sections: ArticleSection[] = [];
  let title: string | undefined;
  let cur: ArticleSection | null = null;
  let buf: string[] = [];
  const close = () => {
    if (cur) { cur.bodyHe = buf.join("\n").replace(/\n{3,}/g, "\n\n").trim(); if (cur.headingHe || cur.bodyHe) sections.push(cur); }
    cur = null; buf = [];
  };
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, "");
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    const bold = /^\*\*([^*]{2,80})\*\*:?$/.exec(line.trim());
    if (h) {
      const level = (h[1] ?? "").length; const t = stripInline(h[2] ?? "");
      if (level === 1 && title === undefined && !sections.length && !cur) { title = t; continue; }
      close(); cur = emptySection(t); continue;
    }
    if (bold) { close(); cur = emptySection(stripInline(bold[1] ?? "")); continue; }
    if (!cur) { if (!line.trim()) continue; cur = emptySection(""); }
    buf.push(line.replace(/\*\*(.+?)\*\*/g, "$1"));
  }
  close();
  return { ...(title ? { title } : {}), sections };
}

/** סלאג באנגלית בלבד: אותיות קטנות, ספרות ומקפים. מחזיר "" אם אין תווים לטיניים. */
export function slugify(input: string): string {
  return (input ?? "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
}
export const isValidSlug = (s: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 80;

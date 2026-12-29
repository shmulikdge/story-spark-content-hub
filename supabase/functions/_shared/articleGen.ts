// מחולל מאמרים (Gemini). פלט JSON קשיח שמתאים לשדות מודל "מאמר חדש".
import { capWords } from "./enrich.ts";

export interface GeneratedArticle {
  title_he: string; title_en: string; slug: string; meta_description: string;
  excerpt_he: string; excerpt_en: string; tags: string; content_markdown: string;
}

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/[ \t]+/g, " ").trim().slice(0, n) : "");

export function slugifyEn(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/, "");
}

export function buildArticlePrompt(topic: string, targetProducts: string[]): string {
  return [
    "You write helpful Hebrew articles for a pet-gear affiliate site. Return ONLY JSON.",
    "Rules: write in natural Hebrew (RTL). No fake personal experience, no invented reviews, statistics, studies or prices. Be practical and honest; mention trade-offs.",
    "content_markdown: use '## ' headings, '- ' bullet lists and, when comparing options, a Markdown table (| a | b |). Do not include an H1. 500-900 words.",
    "If target products are given, mention them naturally as options, without claiming you tested them.",
    "slug: English kebab-case. meta_description: max 160 characters, Hebrew. tags: comma-separated Hebrew tags (max 6).",
    `Topic: ${clip(topic, 200)}`,
    targetProducts.length ? `Target products:\n${targetProducts.slice(0, 8).map((t) => `- ${clip(t, 120)}`).join("\n")}` : "",
  ].filter(Boolean).join("\n");
}

export const ARTICLE_SCHEMA = {
  type: "OBJECT",
  required: ["title_he", "title_en", "slug", "meta_description", "excerpt_he", "excerpt_en", "tags", "content_markdown"],
  properties: Object.fromEntries(["title_he", "title_en", "slug", "meta_description", "excerpt_he", "excerpt_en", "tags", "content_markdown"].map((k) => [k, { type: "STRING" }])),
};

export function parseArticle(text: string): GeneratedArticle {
  let v: unknown;
  try { v = JSON.parse(text); } catch { throw new Error("INVALID_AI_RESPONSE"); }
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("INVALID_AI_RESPONSE");
  const r = v as Record<string, unknown>;
  const title_he = clip(r["title_he"], 140);
  const content = typeof r["content_markdown"] === "string" ? r["content_markdown"].replace(/\r\n?/g, "\n").trim().slice(0, 20000) : "";
  if (!title_he || content.length < 80) throw new Error("INVALID_AI_RESPONSE");
  const title_en = clip(r["title_en"], 140);
  const meta = clip(r["meta_description"], 160);
  const tags = clip(r["tags"], 200).split(",").map((t) => t.trim()).filter(Boolean).slice(0, 6).join(", ");
  return {
    title_he, title_en,
    slug: slugifyEn(clip(r["slug"], 100)) || slugifyEn(title_en),
    meta_description: meta,
    excerpt_he: clip(r["excerpt_he"], 300),
    excerpt_en: clip(r["excerpt_en"], 300),
    tags,
    content_markdown: content.replace(/^#\s+.*\n+/, ""),
  };
}
export { capWords };

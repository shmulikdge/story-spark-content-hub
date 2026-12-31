import { SITE_URL } from "@/lib/site";

export interface FeedItem { title: string; description: string; link: string; image: string; date?: string | null; guid?: string }

export const xmlEscape = (s: string) =>
  s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

const clip = (s: string, n: number) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };

export const isHttpsImage = (u: unknown): u is string => typeof u === "string" && /^https:\/\/[^\s<>"]+$/i.test(u);

function mimeOf(url: string): string {
  const ext = url.split("?")[0]!.split(".").pop()?.toLowerCase();
  return ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : ext === "gif" ? "image/gif" : "image/jpeg";
}

/** RSS 2.0 עם media:content ו-enclosure. פריטים בלי תמונת https או בלי כותרת/קישור נשמטים. */
export function buildPinterestFeed(items: FeedItem[], now = new Date()): string {
  const seen = new Set<string>();
  const body = items
    .filter((i) => i.title?.trim() && i.link && isHttpsImage(i.image))
    .filter((i) => (seen.has(i.link) ? false : (seen.add(i.link), true)))
    .map((i) => {
      const title = xmlEscape(clip(i.title, 100));
      const desc = xmlEscape(clip(i.description || i.title, 500));
      const d = i.date ? new Date(i.date) : null;
      const pub = d && !Number.isNaN(d.getTime()) ? `\n      <pubDate>${d.toUTCString()}</pubDate>` : "";
      return `    <item>
      <title>${title}</title>
      <link>${xmlEscape(i.link)}</link>
      <guid isPermaLink="true">${xmlEscape(i.guid ?? i.link)}</guid>
      <description>${desc}</description>${pub}
      <enclosure url="${xmlEscape(i.image)}" length="0" type="${mimeOf(i.image)}" />
      <media:content url="${xmlEscape(i.image)}" medium="image" type="${mimeOf(i.image)}" />
    </item>`;
    }).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Our Pet Path</title>
    <link>${SITE_URL}/</link>
    <description>${xmlEscape("מוצרים ומדריכים לבעלי חיות מחמד | Pet products and guides")}</description>
    <language>he</language>
    <lastBuildDate>${now.toUTCString()}</lastBuildDate>
    <atom:link href="${SITE_URL}/pinterest-feed.xml" rel="self" type="application/rss+xml" />
${body}
  </channel>
</rss>`;
}

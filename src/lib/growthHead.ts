import { absUrl } from "@/lib/site";
import { breadcrumbLd, SITE_NAME } from "@/lib/seo";
import type { PageLang } from "@/data/legal";

export const langPath = (path: string, lang: PageLang) => `${path}${lang === "en" ? (path.includes("?") ? "&" : "?") + "lang=en" : ""}`;

/** head לדפי הצמיחה (כלים, חבילות, מדריכי קנייה): canonical + hreflang הדדי + breadcrumb + נתונים מובנים נוספים. */
export function growthHead(o: { path: string; lang: PageLang; title: string; description: string; home: string; noindex?: boolean; ld?: unknown[]; image?: string }) {
  const title = `${o.title} | ${SITE_NAME}`;
  const desc = o.description.length > 158 ? `${o.description.slice(0, 155)}...` : o.description;
  const scripts = [breadcrumbLd([{ name: o.home, path: "/" }, { name: o.title, path: langPath(o.path, o.lang) }]), ...(o.ld ?? [])]
    .map((x) => ({ type: "application/ld+json", children: JSON.stringify(x) }));
  return {
    meta: [
      { title },
      { name: "description", content: desc },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:locale", content: o.lang === "en" ? "en_US" : "he_IL" },
      ...(o.image ? [{ property: "og:image", content: o.image }] : []),
      ...(o.noindex ? [{ name: "robots", content: "noindex, follow" }] : []),
    ],
    links: [
      { rel: "canonical", href: absUrl(langPath(o.path, o.lang)) },
      { rel: "alternate", hrefLang: "he", href: absUrl(o.path) },
      { rel: "alternate", hrefLang: "en", href: absUrl(langPath(o.path, "en")) },
      { rel: "alternate", hrefLang: "x-default", href: absUrl(o.path) },
    ],
    scripts,
  };
}

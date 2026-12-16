import type { Article } from "@/types";

export const SITE_NAME = "פטבוטיק";

/** תגיות head לעמוד מאמר: כותרת, תיאור, Open Graph, canonical ונתונים מובנים (Article) לגוגל. */
export function articleHead(article: Article | undefined) {
  if (!article) return { meta: [{ title: `מאמר — ${SITE_NAME}` }] };
  const title = `${article.titleHe} | ${SITE_NAME}`;
  const description = article.excerptHe.length > 158 ? `${article.excerptHe.slice(0, 155)}...` : article.excerptHe;
  const image = article.cover ? undefined : article.image;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.titleHe,
    description: article.excerptHe,
    inLanguage: "he",
    datePublished: article.date,
    dateModified: article.date,
    author: { "@type": "Organization", name: SITE_NAME },
    publisher: { "@type": "Organization", name: SITE_NAME },
    ...(image ? { image } : {}),
  };
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "article" },
      { property: "article:published_time", content: article.date },
      ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
    ],
    links: [{ rel: "canonical", href: `/articles/${article.id}` }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(ld) }],
  };
}

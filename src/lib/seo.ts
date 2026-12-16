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

export interface ProductSeo {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  price: number | null;
  rating: number | null;
}

/** תגיות head לדף מוצר, כולל נתונים מובנים מסוג Product (מחיר ודירוג) שמאפשרים תוצאות עשירות בגוגל. */
export function productHead(p: ProductSeo | null | undefined) {
  if (!p) return { meta: [{ title: `פרטי מוצר — ${SITE_NAME}` }, { name: "robots", content: "noindex" }] };
  const title = `${p.title} | ${SITE_NAME}`;
  const raw = p.description?.trim() || `${p.title}. מוצר נבחר לחיות מחמד בפטבוטיק, עם קישור רכישה ישיר.`;
  const description = raw.length > 158 ? `${raw.slice(0, 155)}...` : raw;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: raw,
    ...(p.imageUrl ? { image: p.imageUrl } : {}),
    ...(p.rating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: 1 } } : {}),
    ...(p.price !== null ? { offers: { "@type": "Offer", priceCurrency: "ILS", price: p.price, availability: "https://schema.org/InStock" } } : {}),
  };
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "product" },
      ...(p.imageUrl ? [{ property: "og:image", content: p.imageUrl }, { name: "twitter:image", content: p.imageUrl }] : []),
    ],
    links: [{ rel: "canonical", href: `/product/${p.id}` }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(ld) }],
  };
}

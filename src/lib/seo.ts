import { faqLd, guideFor } from "@/data/categoryGuides";
import { aggregateOfferLd, type Offer } from "@/lib/offers";
import { absUrl } from "@/lib/site";
import type { Article } from "@/types";
import { getCategory, getPet, getSubcategory } from "@/data/taxonomy";

export const SITE_NAME = "פטבוטיק";

/** תגיות head לעמוד מאמר: כותרת, תיאור, Open Graph, canonical ונתונים מובנים (Article) לגוגל. */
export function articleHead(article: Article | undefined) {
  if (!article) return { meta: [{ title: `מאמר — ${SITE_NAME}` }] };
  const title = `${article.titleHe} | ${SITE_NAME}`;
  const description = article.excerptHe.length > 158 ? `${article.excerptHe.slice(0, 155)}...` : article.excerptHe;
  const image = article.cover ? undefined : article.image || undefined;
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
      { property: "og:url", content: absUrl(`/articles/${article.id}`) },
      ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
    ],
    links: [{ rel: "canonical", href: absUrl(`/articles/${article.id}`) }],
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
  offers?: Offer[];
  seoTitle?: string;
  seoDescription?: string;
}

/** תגיות head לדף מוצר, כולל נתונים מובנים מסוג Product (מחיר ודירוג) שמאפשרים תוצאות עשירות בגוגל. */
export function productHead(p: ProductSeo | null | undefined) {
  if (!p) return { meta: [{ title: `פרטי מוצר — ${SITE_NAME}` }, { name: "robots", content: "noindex" }] };
  const title = p.seoTitle?.trim() || `${p.title} | ${SITE_NAME}`;
  const raw = p.seoDescription?.trim() || p.description?.trim() || `${p.title}. מוצר נבחר לחיות מחמד בפטבוטיק, עם קישור רכישה ישיר.`;
  const description = raw.length > 158 ? `${raw.slice(0, 155)}...` : raw;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: raw,
    ...(p.imageUrl ? { image: p.imageUrl } : {}),
    ...(p.rating ? { aggregateRating: { "@type": "AggregateRating", ratingValue: p.rating, reviewCount: 1 } } : {}),
    ...(() => {
      // AggregateOffer רק ממחירים שמוצגים בפועל (לא "בדוק בחנות"); אחרת נופלים להצעה הבודדת הישנה
      const agg = p.offers?.length ? aggregateOfferLd(p.offers) : null;
      if (agg) return { offers: agg };
      return p.price !== null && !p.offers?.length ? { offers: { "@type": "Offer", priceCurrency: "ILS", price: p.price, availability: "https://schema.org/InStock" } } : {};
    })(),
  };
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "product" },
      { property: "og:locale", content: "he_IL" },
      { property: "og:url", content: absUrl(`/product/${p.id}`) },
      ...(p.imageUrl ? [{ property: "og:image", content: p.imageUrl }, { name: "twitter:image", content: p.imageUrl }] : []),
    ],
    links: [{ rel: "canonical", href: absUrl(`/product/${p.id}`) }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(ld) }],
  };
}

/** כותרת ותיאור ייחודיים לעמוד חנות לפי חיה / קטגוריה / תת-קטגוריה. */
export function shopMeta(search: { pet?: string; category?: string; sub?: string }) {
  const pet = getPet(search.pet);
  const category = getCategory(search.category);
  const sub = getSubcategory(search.category, search.sub);
  const parts = [sub?.label ?? category?.label, pet ? `ל${pet.label}` : undefined].filter(Boolean);
  const heading = parts.length ? parts.join(" ") : "חנות";
  const title = `${heading} | ${SITE_NAME}`;
  const description = parts.length
    ? `${heading}: מבחר מוצרים נבחרים עם השוואת מחירים וקישור ישיר לחנות. מסננים לפי מחיר, צבע, צורה וחומר.`
    : "מוצרים לכלבים, חתולים, מכרסמים, דגים ותוכים, לפי קטגוריה, מחיר, צבע, צורה וחומר.";
  return { heading, title, description };
}

export function shopHead(search: { pet?: string; category?: string; sub?: string }) {
  const { title, description } = shopMeta(search);
  const q = new URLSearchParams();
  for (const k of ["pet", "category", "sub"] as const) if (search[k]) q.set(k, search[k] as string);
  const url = absUrl(`/shop${q.toString() ? `?${q}` : ""}`);
  return {
    links: [{ rel: "canonical", href: url }],
    meta: [
      { property: "og:url", content: url },
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:locale", content: "he_IL" },
      { name: "twitter:card", content: "summary" },
    ],
    // FAQPage רק כשהמדריך באמת מוצג בעמוד (בלי סינון לקטגוריה)
    ...(() => {
      const g = search.category || search.sub ? null : guideFor(search.pet);
      return g ? { scripts: [{ type: "application/ld+json", children: JSON.stringify(faqLd(g)) }] } : {};
    })(),
  };
}

import { faqLd, guideFor } from "@/data/categoryGuides";
import { aggregateOfferLd, type Offer } from "@/lib/offers";
import { absUrl } from "@/lib/site";
import type { Article } from "@/types";
import { getCategory, getPet, getSubcategory } from "@/data/taxonomy";

export const SITE_NAME = "Our Pet Path";

/** BreadcrumbList ל-JSON-LD. הנתיבים יחסיים ויהפכו לכתובות מוחלטות באתר הראשי. */
export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absUrl(it.path) })),
  };
}
const ldScript = (o: unknown) => ({ type: "application/ld+json", children: JSON.stringify(o) });

/** תגיות head לעמוד מאמר: כותרת, תיאור, Open Graph, canonical ונתונים מובנים (Article) לגוגל. */
export function articleHead(article: Article | undefined) {
  if (!article) return { meta: [{ title: `מאמר — ${SITE_NAME}` }] };
  const title = `${article.titleHe} | ${SITE_NAME}`;
  const rawDesc = article.metaDescription?.trim() || article.excerptHe;
  const description = rawDesc.length > 158 ? `${rawDesc.slice(0, 155)}...` : rawDesc;
  const image = article.cover ? undefined : article.image || undefined;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.titleHe,
    description,
    inLanguage: "he",
    datePublished: article.date,
    dateModified: article.updatedAt && article.updatedAt >= article.date ? article.updatedAt : article.date,
    author: article.author?.trim() && article.author.trim() !== SITE_NAME ? { "@type": "Person", name: article.author.trim() } : { "@type": "Organization", name: SITE_NAME },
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
      { property: "og:locale", content: "he_IL" },
      { property: "article:published_time", content: article.date },
      ...(article.updatedAt ? [{ property: "article:modified_time", content: article.updatedAt }] : []),
      { property: "og:url", content: absUrl(`/articles/${article.id}`) },
      ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
    ],
    links: [{ rel: "canonical", href: absUrl(`/articles/${article.id}`) }],
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(ld) },
      ldScript(breadcrumbLd([{ name: "בית", path: "/" }, { name: "מאמרים", path: "/articles" }, { name: article.titleHe, path: `/articles/${article.id}` }])),
    ],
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
  category?: string;
}

/** תגיות head לדף מוצר, כולל נתונים מובנים מסוג Product (מחיר ודירוג) שמאפשרים תוצאות עשירות בגוגל. */
export function productHead(p: ProductSeo | null | undefined) {
  if (!p) return { meta: [{ title: `פרטי מוצר — ${SITE_NAME}` }, { name: "robots", content: "noindex" }] };
  const title = p.seoTitle?.trim() || `${p.title} | ${SITE_NAME}`;
  const raw = p.seoDescription?.trim() || p.description?.trim() || `${p.title}. מוצר נבחר לחיות מחמד ב-Our Pet Path, עם קישור רכישה ישיר.`;
  const description = raw.length > 158 ? `${raw.slice(0, 155)}...` : raw;
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description: raw,
    ...(p.imageUrl ? { image: p.imageUrl } : {}),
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
    scripts: [
      { type: "application/ld+json", children: JSON.stringify(ld) },
      ldScript(breadcrumbLd(productCrumbs(p))),
    ],
  };
}

/** בית > קטגוריה > מוצר (ב-JSON-LD; בעמוד עצמו יש גם תת-קטגוריה). */
export function productCrumbs(p: { id: string; title: string; category?: string }) {
  const cat = getCategory(p.category);
  return [
    { name: "בית", path: "/" },
    ...(cat ? [{ name: cat.label, path: `/shop?category=${cat.id}` }] : [{ name: "חנות", path: "/shop" }]),
    { name: p.title, path: `/product/${p.id}` },
  ];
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

/** סינון, חיפוש ומיון הם ממשק פנימי: לא מאנדקסים אותם (follow נשאר), וה-canonical מצביע לכתובת הנקייה. */
export function isFilteredShop(search: Record<string, unknown>) {
  return ["q", "min", "max", "color", "shape", "material", "source", "sale", "sort", "size", "need", "feature", "instock"].some((k) => search[k] !== undefined && search[k] !== "");
}

export function shopHead(search: { pet?: string; category?: string; sub?: string }) {
  const { title, description } = shopMeta(search);
  const q = new URLSearchParams();
  for (const k of ["pet", "category", "sub"] as const) if (search[k]) q.set(k, search[k] as string);
  const url = absUrl(`/shop${q.toString() ? `?${q}` : ""}`);
  return {
    links: [{ rel: "canonical", href: url }],
    meta: [
      ...(isFilteredShop(search as Record<string, unknown>) ? [{ name: "robots", content: "noindex,follow" }] : []),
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

export interface CourseSeo {
  slug: string;
  title: string;
  description: string;
  thumbnail: string;
  kind: "course" | "video";
  creatorName?: string;
  embedUrl?: string;
  /** תאריך העלאה (ISO). נדרש ל-VideoObject; בלעדיו משתמשים ב-Course. */
  uploadDate?: string;
  lessonCount: number;
}

/** כותרת, canonical ונתונים מובנים לעמוד קורס באקדמיה: VideoObject לסרטון בודד עם תאריך, אחרת Course. */
export function courseHead(c: CourseSeo | null | undefined) {
  if (!c) return { meta: [{ title: `קורס באקדמיה | ${SITE_NAME}` }] };
  const title = `${c.title} | ${SITE_NAME}`;
  const raw = c.description || `${c.title}: קורס וידאו עם שיעורים באקדמיה של ${SITE_NAME}.`;
  const description = raw.length > 158 ? `${raw.slice(0, 155)}...` : raw;
  const path = `/academy/${c.slug}`;
  const ld = c.kind === "video" && c.uploadDate && c.thumbnail
    ? { "@context": "https://schema.org", "@type": "VideoObject", name: c.title, description: raw, thumbnailUrl: c.thumbnail, uploadDate: c.uploadDate, inLanguage: "he", ...(c.embedUrl ? { embedUrl: c.embedUrl } : {}) }
    : { "@context": "https://schema.org", "@type": "Course", name: c.title, description: raw, inLanguage: "he", provider: { "@type": "Organization", name: SITE_NAME, sameAs: absUrl("/") }, ...(c.creatorName ? { author: { "@type": "Person", name: c.creatorName } } : {}), ...(c.lessonCount ? { numberOfLessons: c.lessonCount } : {}) };
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: c.kind === "video" ? "video.other" : "website" },
      { property: "og:locale", content: "he_IL" },
      { property: "og:url", content: absUrl(path) },
      ...(c.thumbnail ? [{ property: "og:image", content: c.thumbnail }, { name: "twitter:image", content: c.thumbnail }] : []),
    ],
    links: [{ rel: "canonical", href: absUrl(path) }],
    scripts: [ldScript(ld), ldScript(breadcrumbLd([{ name: "בית", path: "/" }, { name: "אקדמיה", path: "/academy" }, { name: c.title, path }]))],
  };
}

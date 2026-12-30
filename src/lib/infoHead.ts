import { absUrl } from "@/lib/site";
import { breadcrumbLd, SITE_NAME } from "@/lib/seo";
import { CONTACT, FAQ, LEGAL_PATHS, PAGES, UI, type LegalKey, type PageLang } from "@/data/legal";

export const infoUrl = (key: LegalKey, lang: PageLang) => `${LEGAL_PATHS[key]}${lang === "en" ? "?lang=en" : ""}`;

export function infoMeta(key: LegalKey, lang: PageLang) {
  if (key === "contact") return CONTACT[lang];
  if (key === "faq") return FAQ[lang];
  return PAGES[key][lang];
}

/** head לדפי המידע: כותרת, תיאור, canonical לכל שפה, hreflang הדדי ונתונים מובנים. */
export function infoHead(key: LegalKey, lang: PageLang) {
  const m = infoMeta(key, lang);
  const title = `${m.title} | ${SITE_NAME}`;
  const scripts: { type: string; children: string }[] = [
    { type: "application/ld+json", children: JSON.stringify(breadcrumbLd([{ name: UI[lang].home, path: "/" }, { name: m.title, path: infoUrl(key, lang) }])) },
  ];
  if (key === "faq") {
    scripts.push({
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org", "@type": "FAQPage", inLanguage: lang,
        mainEntity: FAQ[lang].items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
      }),
    });
  }
  return {
    meta: [
      { title },
      { name: "description", content: m.description },
      { property: "og:title", content: title },
      { property: "og:description", content: m.description },
      { property: "og:locale", content: lang === "en" ? "en_US" : "he_IL" },
    ],
    links: [
      { rel: "canonical", href: absUrl(infoUrl(key, lang)) },
      { rel: "alternate", hrefLang: "he", href: absUrl(infoUrl(key, "he")) },
      { rel: "alternate", hrefLang: "en", href: absUrl(infoUrl(key, "en")) },
      { rel: "alternate", hrefLang: "x-default", href: absUrl(infoUrl(key, "he")) },
    ],
    scripts,
  };
}

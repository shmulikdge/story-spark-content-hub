import { SITE_URL } from "@/lib/site";

const e = encodeURIComponent;

/** קישורי עומק מוכנים לכלי גוגל עבור כתובת מסוימת באתר. מניחים נכס מסוג "קידומת כתובת" (URL prefix) של הדומיין. */
export function propertyId(site = SITE_URL) {
  return `${site.replace(/\/+$/, "")}/`;
}

export const toFullUrl = (pathOrUrl: string, site = SITE_URL) => {
  const s = pathOrUrl.trim();
  if (/^https?:\/\//i.test(s)) return s;
  return `${site}${s.startsWith("/") ? s : `/${s}`}`;
};

export function pageTools(pathOrUrl: string, site = SITE_URL) {
  const url = toFullUrl(pathOrUrl, site);
  const rid = e(propertyId(site));
  return [
    { id: "inspect", label: "בדיקת כתובת ב-Search Console", href: `https://search.google.com/search-console/inspect?resource_id=${rid}&id=${e(url)}` },
    { id: "rich", label: "Rich Results Test", href: `https://search.google.com/test/rich-results?url=${e(url)}` },
    { id: "pagespeed", label: "PageSpeed Insights", href: `https://pagespeed.web.dev/analysis?url=${e(url)}` },
    { id: "schema", label: "Schema Markup Validator", href: `https://validator.schema.org/#url=${e(url)}` },
    { id: "mobile", label: "גרסה שמורה בגוגל (cache: חיפוש)", href: `https://www.google.com/search?q=${e(`site:${url}`)}` },
  ];
}

export function siteTools(site = SITE_URL, gtmId = "") {
  const rid = e(propertyId(site));
  const host = new URL(site).host;
  return [
    {
      group: "Google Search Console",
      links: [
        { label: "סקירה", href: `https://search.google.com/search-console?resource_id=${rid}` },
        { label: "ביצועים (קליקים, חשיפות, שאילתות)", href: `https://search.google.com/search-console/performance/search-analytics?resource_id=${rid}` },
        { label: "אינדוקס עמודים", href: `https://search.google.com/search-console/index?resource_id=${rid}` },
        { label: "שליחת Sitemap", href: `https://search.google.com/search-console/sitemaps?resource_id=${rid}` },
        { label: "נתוני חוויית עמוד (Core Web Vitals)", href: `https://search.google.com/search-console/core-web-vitals?resource_id=${rid}` },
        { label: "תוצאות עשירות ונתונים מובנים", href: `https://search.google.com/search-console/rich-results?resource_id=${rid}` },
        { label: "אבטחה ופעולות ידניות", href: `https://search.google.com/search-console/manual-actions?resource_id=${rid}` },
      ],
    },
    {
      group: "Google Analytics ו-Tag Manager",
      links: [
        { label: "Google Analytics (GA4)", href: "https://analytics.google.com/analytics/web/" },
        { label: "דוח זמן אמת: בדיקת אירוע affiliate_click", href: "https://analytics.google.com/analytics/web/#/realtime" },
        { label: gtmId ? `Tag Manager (קונטיינר ${gtmId})` : "Tag Manager", href: "https://tagmanager.google.com/" },
        { label: "Looker Studio (דוחות)", href: "https://lookerstudio.google.com/" },
      ],
    },
    {
      group: "בדיקות ובריאות האתר",
      links: [
        { label: "חיפוש site: (מה נמצא באינדקס)", href: `https://www.google.com/search?q=${e(`site:${host}`)}` },
        { label: "Sitemap של האתר", href: `${site}/sitemap.xml` },
        { label: "robots.txt של האתר", href: `${site}/robots.txt` },
        { label: "PageSpeed: דף הבית", href: `https://pagespeed.web.dev/analysis?url=${e(site + "/")}` },
        { label: "Rich Results Test: דף הבית", href: `https://search.google.com/test/rich-results?url=${e(site + "/")}` },
        { label: "Bing Webmaster Tools", href: "https://www.bing.com/webmasters" },
      ],
    },
    {
      group: "תשתית",
      links: [
        { label: "Supabase (מסד נתונים, פונקציות, סודות)", href: "https://supabase.com/dashboard/project/jciuwwjtpnehzfexgatp" },
        { label: "סודות הפונקציות (Edge Function Secrets)", href: "https://supabase.com/dashboard/project/jciuwwjtpnehzfexgatp/functions/secrets" },
        { label: "Vercel", href: "https://vercel.com/dashboard" },
        { label: "Hostinger (דומיין)", href: "https://hpanel.hostinger.com/" },
      ],
    },
    {
      group: "רשתות שותפים והכנסות",
      links: [
        { label: "Impact", href: "https://app.impact.com/" },
        { label: "AliExpress Affiliate (Portals)", href: "https://portals.aliexpress.com/" },
        { label: "Amazon Associates", href: "https://affiliate-program.amazon.com/" },
        { label: "eBay Partner Network", href: "https://partnernetwork.ebay.com/" },
        { label: "Temu Affiliate", href: "https://www.temu.com/affiliate_recruit.html" },
      ],
    },
  ];
}

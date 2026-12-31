import { CONSENT_KEY, hasAnalyticsConsent } from "@/lib/consent";

/** Google Analytics 4: נטען רק כשמוגדר VITE_GA_MEASUREMENT_ID תקין (למשל G-XXXXXXXXXX). */
const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const ID = /^G-[A-Z0-9]{4,}$/.test(env["VITE_GA_MEASUREMENT_ID"] ?? "") ? (env["VITE_GA_MEASUREMENT_ID"] as string) : "";
const GSC = (env["VITE_GSC_VERIFICATION"] ?? "").trim();
/** Google Tag Manager. ברירת המחדל היא הקונטיינר של האתר; VITE_GTM_ID=off מכבה. */
const GTM_RAW = (env["VITE_GTM_ID"] ?? "GTM-T99NHZ3Z").trim();
export const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/.test(GTM_RAW) ? GTM_RAW : "";

type Gtag = (...args: unknown[]) => void;
const INTERNAL_KEY = "opp_internal";

export function analyticsHead() {
  return {
    meta: GSC ? [{ name: "google-site-verification", content: GSC }] : [],
    // GTM ו-gtag.js לא נטענים יחד, כדי לא לספור צפיות פעמיים. עם GTM מגדירים את GA4 בתוך הקונטיינר.
    // GTM נטען רק אחרי הסכמה ("אישור הכל"). עד אז gtag/dataLayer לא שולחים כלום. GTM ו-gtag.js לא נטענים יחד, כדי לא לספור צפיות פעמיים.
    scripts: GTM_ID
      ? [{ children: `(function(){var K='${CONSENT_KEY}',IK='${INTERNAL_KEY}';window.dataLayer=window.dataLayer||[];function ok(){try{return JSON.parse(localStorage.getItem(K)||'{}').choice==='all'}catch(e){return false}}function internal(){try{return /^\\/admin/i.test(location.pathname)||localStorage.getItem(IK)==='1'}catch(e){return false}}window.__oppConsent=ok()?'all':'essential';window.gtag=function(){if(window.__oppConsent==='all'&&!internal())dataLayer.push(arguments)};var loaded=false;window.oppLoadAnalytics=function(){if(loaded||internal())return;loaded=true;(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}')};if(ok())window.oppLoadAnalytics()})();` }]
      : ID
        ? [{ children: `(function(){var K='${CONSENT_KEY}',IK='${INTERNAL_KEY}';window.dataLayer=window.dataLayer||[];function ok(){try{return JSON.parse(localStorage.getItem(K)||'{}').choice==='all'}catch(e){return false}}function internal(){try{return /^\\/admin/i.test(location.pathname)||localStorage.getItem(IK)==='1'}catch(e){return false}}window.__oppConsent=ok()?'all':'essential';window.gtag=function(){if(window.__oppConsent==='all'&&!internal())dataLayer.push(arguments)};var loaded=false;window.oppLoadAnalytics=function(){if(loaded||internal())return;loaded=true;var j=document.createElement('script');j.async=true;j.src='https://www.googletagmanager.com/gtag/js?id=${ID}';document.head.appendChild(j);window.gtag('js',new Date());window.gtag('config','${ID}')};if(ok())window.oppLoadAnalytics()})();` }]
        : [],
  };
}


/** האם הנתיב הוא אזור הניהול (לא תלוי באותיות גדולות/קטנות). */
export function isAdminPath(pathname: string): boolean {
  return pathname.toLowerCase().startsWith("/admin");
}

/** מסמן את הדפדפן כתנועה פנימית: לא נספר ב-GA4/GTM וגם לא בטבלת הקליקים. נקרא מאזור הניהול. */
export function markInternalTraffic() {
  try {
    window.localStorage.setItem(INTERNAL_KEY, "1");
    (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({ internal_traffic: true });
  } catch { /* ignore */ }
}

function isInternal(): boolean {
  if (typeof window === "undefined") return true;
  if (isAdminPath(window.location.pathname)) return true;
  try { return window.localStorage.getItem(INTERNAL_KEY) === "1"; } catch { return false; }
}

export interface AffiliateClick {
  productId?: string;
  productName?: string;
  source?: string;
  /** best_price | alternative | card */
  offerType?: string;
}

/** אירוע קליק יוצא לקישור שותפים בדפים ציבוריים בלבד: { store, product_id, offer_type }. */
export function trackAffiliateClick({ productId, productName, source, offerType = "card" }: AffiliateClick) {
  if (isInternal()) return;
  try {
    if (!hasAnalyticsConsent()) throw new Error("no consent");
    const payload = { store: source, product_id: productId, offer_type: offerType };
    const g = (window as unknown as { gtag?: Gtag }).gtag;
    g?.("event", "affiliate_click", { ...payload, transport_type: "beacon" });
    // אירוע dataLayer רגיל, כדי שאפשר יהיה להגדיר טריגר ב-GTM לפי event = affiliate_click
    (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({ event: "affiliate_click", ...payload });
  } catch { /* אנליטיקה לא צריכה לשבור את הקליק */ }
  logClick({ productId, productName, source });
}

/** רושם את הקליק במסד (טבלת affiliate_clicks) לצורך לוח ההכנסות. נכשל בשקט. */
function logClick({ productId, productName, source }: AffiliateClick) {
  if (!source || typeof window === "undefined") return;
  void import("@/lib/supabase")
    .then(({ supabase }) =>
      supabase.from("affiliate_clicks").insert({ source_slug: source, product_id: productId?.slice(0, 64), product_name: productName?.slice(0, 200) }),
    )
    .catch(() => undefined);
}

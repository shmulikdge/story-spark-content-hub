/** Google Analytics 4: נטען רק כשמוגדר VITE_GA_MEASUREMENT_ID תקין (למשל G-XXXXXXXXXX). */
const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const ID = /^G-[A-Z0-9]{4,}$/.test(env["VITE_GA_MEASUREMENT_ID"] ?? "") ? (env["VITE_GA_MEASUREMENT_ID"] as string) : "";
const GSC = (env["VITE_GSC_VERIFICATION"] ?? "").trim();
/** Google Tag Manager. ברירת המחדל היא הקונטיינר של האתר; VITE_GTM_ID=off מכבה. */
const GTM_RAW = (env["VITE_GTM_ID"] ?? "GTM-T99NHZ3Z").trim();
export const GTM_ID = /^GTM-[A-Z0-9]{4,12}$/.test(GTM_RAW) ? GTM_RAW : "";

type Gtag = (...args: unknown[]) => void;

export function analyticsHead() {
  return {
    meta: GSC ? [{ name: "google-site-verification", content: GSC }] : [],
    // GTM ו-gtag.js לא נטענים יחד, כדי לא לספור צפיות פעמיים. עם GTM מגדירים את GA4 בתוך הקונטיינר.
    scripts: GTM_ID
      ? [{ children: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');` }]
      : ID
        ? [
            { src: `https://www.googletagmanager.com/gtag/js?id=${ID}`, async: true },
            { children: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${ID}');` },
          ]
        : [],
  };
}

export interface AffiliateClick {
  productId?: string;
  productName?: string;
  source?: string;
}

/** אירוע קליק יוצא לקישור שותפים. לא עושה כלום אם GA לא טעון. */
export function trackAffiliateClick({ productId, productName, source }: AffiliateClick) {
  try {
    const g = (window as unknown as { gtag?: Gtag }).gtag;
    g?.("event", "affiliate_click", { product_id: productId, product_name: productName, store: source, transport_type: "beacon" });
    // אירוע dataLayer רגיל, כדי שאפשר יהיה להגדיר טריגר ב-GTM לפי event = affiliate_click
    (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({ event: "affiliate_click", product_id: productId, product_name: productName, store: source });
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

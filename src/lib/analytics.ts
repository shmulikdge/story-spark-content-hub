/** Google Analytics 4: נטען רק כשמוגדר VITE_GA_MEASUREMENT_ID תקין (למשל G-XXXXXXXXXX). */
const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const ID = /^G-[A-Z0-9]{4,}$/.test(env["VITE_GA_MEASUREMENT_ID"] ?? "") ? (env["VITE_GA_MEASUREMENT_ID"] as string) : "";
const GSC = (env["VITE_GSC_VERIFICATION"] ?? "").trim();

type Gtag = (...args: unknown[]) => void;

export function analyticsHead() {
  return {
    meta: GSC ? [{ name: "google-site-verification", content: GSC }] : [],
    scripts: ID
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

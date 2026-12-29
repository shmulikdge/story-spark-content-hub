import { finalize, toNumber, type NormalizedProduct, type StoreSearchAdapter } from "./types.ts";

const DAY = 86_400_000;
/**
 * משלוח מ-shippingOptions. תקף רק כשהבקשה נשלחה עם contextualLocation (country=IL), ולכן האפשרויות מחושבות ליעד.
 * עלות נשמרת רק במטבע התצוגה (ILS): eBay מחזיר USD ב-EBAY_US, ולכן העלות תישאר null ולא תומר בניחוש.
 * ימים: מתאריכי min/maxEstimatedDeliveryDate. בלי אפשרות משלוח מפורשת: הכול null.
 */
export function parseEbayShipping(i: Record<string, unknown>, now = Date.now()) {
  const opts = Array.isArray(i["shippingOptions"]) ? (i["shippingOptions"] as Record<string, unknown>[]) : [];
  const o = opts[0];
  if (!o) return {};
  const cost = o["shippingCost"] as Record<string, unknown> | undefined;
  const shipping_cost = cost && String(cost["currency"]).toUpperCase() === "ILS" ? toNumber(cost["value"]) : null;
  const toDays = (v: unknown) => { const t = typeof v === "string" ? Date.parse(v) : NaN; return Number.isFinite(t) ? Math.max(0, Math.ceil((t - now) / DAY)) : null; };
  return { shipping_cost, shipping_days_min: toDays(o["minEstimatedDeliveryDate"]), shipping_days_max: toDays(o["maxEstimatedDeliveryDate"]), ship_to_country: "IL" };
}

/** eBay Browse API. itemAffiliateWebUrl מוחזר רק כשנשלח affiliateCampaignId (EPN). */
export function parseEbay(json: Record<string, unknown>, now = Date.now()): NormalizedProduct[] {
  const items = Array.isArray(json["itemSummaries"]) ? (json["itemSummaries"] as Record<string, unknown>[]) : [];
  return finalize(items.map((i): NormalizedProduct => {
    const price = i["price"] as Record<string, unknown> | undefined;
    const marking = i["marketingPrice"] as Record<string, unknown> | undefined;
    const orig = marking?.["originalPrice"] as Record<string, unknown> | undefined;
    const image = i["image"] as Record<string, unknown> | undefined;
    return {
      store: "ebay",
      external_product_id: String(i["itemId"] ?? ""),
      title: String(i["title"] ?? ""),
      image_url: String(image?.["imageUrl"] ?? ""),
      price: toNumber(price?.["value"]),
      currency: String(price?.["currency"] ?? "USD").toUpperCase(),
      original_price: toNumber(orig?.["value"]),
      commission_rate: null,
      in_stock: true,
      // בלי קישור שותפים (affiliate) לא מחזירים תוצאה: קישור רגיל לא מרוויח עמלה
      affiliate_url: String(i["itemAffiliateWebUrl"] ?? ""),
      ...parseEbayShipping(i, now),
      ean_upc_sku: (Array.isArray(i["gtin"]) ? String((i["gtin"] as unknown[])[0] ?? "") : String(i["gtin"] ?? i["epid"] ?? "")) || null,
    };
  }));
}

let cached: { token: string; exp: number } | null = null;

export const ebayAdapter: StoreSearchAdapter = {
  store: "ebay",
  requiredSecrets: ["EBAY_APP_ID", "EBAY_CERT_ID", "EBAY_CAMPAIGN_ID"],
  async search(query, ctx) {
    if (!/^\d{5,20}$/.test(ctx.env("EBAY_CAMPAIGN_ID")!)) throw new Error("BAD_CONFIG");
    if (!cached || cached.exp < Date.now() + 60_000) {
      const res = await ctx.fetchImpl("https://api.ebay.com/identity/v1/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${btoa(`${ctx.env("EBAY_APP_ID")!}:${ctx.env("EBAY_CERT_ID")!}`)}` },
        body: "grant_type=client_credentials&scope=" + encodeURIComponent("https://api.ebay.com/oauth/api_scope"),
        signal: ctx.signal,
      });
      if (!res.ok) throw new Error("PROVIDER_AUTH");
      const t = (await res.json()) as { access_token?: string; expires_in?: number };
      if (!t.access_token) throw new Error("PROVIDER_AUTH");
      cached = { token: t.access_token, exp: Date.now() + (t.expires_in ?? 7200) * 1000 };
    }
    const res = await ctx.fetchImpl(`https://api.ebay.com/buy/browse/v1/item_summary/search?q=${encodeURIComponent(query)}&limit=20`, {
      headers: {
        Authorization: `Bearer ${cached.token}`,
        "X-EBAY-C-MARKETPLACE-ID": "EBAY_US",
        "X-EBAY-C-ENDUSERCTX": `affiliateCampaignId=${ctx.env("EBAY_CAMPAIGN_ID")!},contextualLocation=${encodeURIComponent("country=IL")}`,
      },
      signal: ctx.signal,
    });
    if (!res.ok) throw new Error(res.status === 401 ? "PROVIDER_AUTH" : "PROVIDER_ERROR");
    return parseEbay((await res.json()) as Record<string, unknown>);
  },
};

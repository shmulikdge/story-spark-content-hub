import { finalize, toNumber, type NormalizedProduct, type StoreSearchAdapter } from "./types.ts";

/** eBay Browse API. itemAffiliateWebUrl מוחזר רק כשנשלח affiliateCampaignId (EPN). */
export function parseEbay(json: Record<string, unknown>): NormalizedProduct[] {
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
        "X-EBAY-C-ENDUSERCTX": `affiliateCampaignId=${ctx.env("EBAY_CAMPAIGN_ID")!}`,
      },
      signal: ctx.signal,
    });
    if (!res.ok) throw new Error(res.status === 401 ? "PROVIDER_AUTH" : "PROVIDER_ERROR");
    return parseEbay((await res.json()) as Record<string, unknown>);
  },
};

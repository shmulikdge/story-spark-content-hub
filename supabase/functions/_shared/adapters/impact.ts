import { finalize, toNumber, type NormalizedProduct, type StoreSearchAdapter } from "./types.ts";

const asString = (v: unknown) => (typeof v === "string" || typeof v === "number" ? String(v) : "");

/**
 * Impact.com Catalog API (ItemSearch). הכתובת `Url` שמוחזרת היא כבר קישור מעקב שותפים.
 * הפירוק סלחני לשמות שדות שונים בין קטלוגים (Gtin / Upc / Sku / Mpn).
 */
export function parseImpact(json: Record<string, unknown>): NormalizedProduct[] {
  const items = Array.isArray(json["Items"]) ? (json["Items"] as Record<string, unknown>[]) : [];
  return finalize(items.map((i): NormalizedProduct => {
    const stock = asString(i["StockAvailability"] ?? i["Availability"]).toLowerCase();
    return {
      store: "impact",
      external_product_id: asString(i["CatalogItemId"] ?? i["Id"]) || asString(i["Sku"]),
      title: asString(i["Name"]),
      image_url: asString(i["ImageUrl"]),
      price: toNumber(i["CurrentPrice"] ?? i["Price"]),
      currency: asString(i["Currency"]).toUpperCase() || "USD",
      original_price: toNumber(i["OriginalPrice"]),
      commission_rate: null,
      in_stock: stock === "" ? true : /in.?stock|available/.test(stock) && !/out|unavailable/.test(stock),
      affiliate_url: asString(i["Url"] ?? i["TrackingUrl"]),
      ean_upc_sku: asString(i["Gtin"] ?? i["Upc"] ?? i["Ean"] ?? i["Sku"] ?? i["Mpn"]) || null,
    };
  }));
}

export const impactAdapter: StoreSearchAdapter = {
  store: "impact",
  requiredSecrets: ["IMPACT_ACCOUNT_SID", "IMPACT_AUTH_TOKEN"],
  async search(query, ctx) {
    const sid = ctx.env("IMPACT_ACCOUNT_SID")!;
    if (!/^[A-Za-z0-9]{10,60}$/.test(sid)) throw new Error("BAD_CONFIG");
    const url = `https://api.impact.com/Mediapartners/${sid}/Catalogs/ItemSearch?Keyword=${encodeURIComponent(query)}&PageSize=20`;
    const res = await ctx.fetchImpl(url, {
      headers: { Accept: "application/json", Authorization: `Basic ${btoa(`${sid}:${ctx.env("IMPACT_AUTH_TOKEN")!}`)}` },
      signal: ctx.signal,
    });
    if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? "PROVIDER_AUTH" : "PROVIDER_ERROR");
    return parseImpact(JSON.parse(await res.text()) as Record<string, unknown>);
  },
};

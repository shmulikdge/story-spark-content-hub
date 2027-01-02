import type { AdapterContext, LiveOffer, OfferRef, StoreAdapter, SyncResult } from "./types.ts";

const DAY = 86_400_000;
const num = (v: unknown): number | null => { const n = typeof v === "string" ? Number(v) : typeof v === "number" ? v : NaN; return Number.isFinite(n) && n >= 0 ? n : null; };
const money = (o: unknown): { value: number; currency: string } | null => {
  const m = o as Record<string, unknown> | undefined;
  const value = m ? num(m["value"]) : null;
  return value === null ? null : { value, currency: String(m?.["currency"] ?? "USD").toUpperCase() };
};

/**
 * מפרש Browse API getItem. מחיר/מטבע כפי שהוחזרו (EBAY_US = בדרך כלל USD), זמינות מ-estimatedAvailabilities.
 * משלוח: רק כשיש shippingOptions; עלות נשמרת רק ב-ILS (לא ממירים בניחוש), ימים מתאריכי משלוח משוערים.
 */
export function parseEbayItem(json: Record<string, unknown>, now = Date.now()): LiveOffer | "missing" {
  const price = money(json["price"]);
  const status = String(((json["estimatedAvailabilities"] as Record<string, unknown>[] | undefined)?.[0] ?? {})["estimatedAvailabilityStatus"] ?? "");
  const ended = json["itemEndDate"] ? Date.parse(String(json["itemEndDate"])) < now : false;
  if (!price || ended) return "missing";
  const orig = money(((json["marketingPrice"] as Record<string, unknown> | undefined) ?? {})["originalPrice"]);
  const opt = (json["shippingOptions"] as Record<string, unknown>[] | undefined)?.[0];
  const cost = opt ? money(opt["shippingCost"]) : null;
  const toDays = (v: unknown) => { const t = typeof v === "string" ? Date.parse(v) : NaN; return Number.isFinite(t) ? Math.max(0, Math.ceil((t - now) / DAY)) : null; };
  const daysMin = opt ? toDays(opt["minEstimatedDeliveryDate"]) : null, daysMax = opt ? toDays(opt["maxEstimatedDeliveryDate"]) : null;
  const shippingCost = cost && cost.currency === "ILS" ? cost.value : null;
  const hasShipping = shippingCost !== null || daysMin !== null || daysMax !== null;
  return {
    price: price.value > 0 ? price.value : null,
    originalPrice: orig && orig.currency === price.currency && orig.value > price.value ? orig.value : null,
    inStock: status !== "OUT_OF_STOCK",
    currency: price.currency,
    ...(hasShipping ? { shipping: { cost: shippingCost, daysMin, daysMax } } : {}),
  };
}

let cached: { token: string; exp: number } | null = null;
async function token(ctx: AdapterContext): Promise<string> {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const res = await ctx.fetchImpl("https://api.ebay.com/identity/v1/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${btoa(`${ctx.env("EBAY_APP_ID")!}:${ctx.env("EBAY_CERT_ID")!}`)}` },
    body: "grant_type=client_credentials&scope=" + encodeURIComponent("https://api.ebay.com/oauth/api_scope"),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error("PROVIDER_AUTH");
  const t = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!t.access_token) throw new Error("PROVIDER_AUTH");
  cached = { token: t.access_token, exp: Date.now() + (t.expires_in ?? 7200) * 1000 };
  return cached.token;
}

export const ebayAdapter: StoreAdapter = {
  store: "ebay",
  batchSize: 10,
  requiredSecrets: ["EBAY_APP_ID", "EBAY_CERT_ID"],
  async fetchLive(items: OfferRef[], ctx: AdapterContext): Promise<SyncResult> {
    const bearer = await token(ctx);
    const out: SyncResult = new Map();
    await Promise.all(items.map(async (i) => {
      const res = await ctx.fetchImpl(`https://api.ebay.com/buy/browse/v1/item/${encodeURIComponent(i.externalId)}`, {
        headers: { Authorization: `Bearer ${bearer}`, "X-EBAY-C-MARKETPLACE-ID": "EBAY_US", "X-EBAY-C-ENDUSERCTX": `contextualLocation=${encodeURIComponent("country=IL")}` },
        signal: AbortSignal.timeout(10000),
      });
      if (res.status === 404) { await res.body?.cancel(); out.set(i.externalId, "missing"); return; }
      if (!res.ok) { await res.body?.cancel(); throw new Error("PROVIDER_ERROR"); }
      out.set(i.externalId, parseEbayItem((await res.json()) as Record<string, unknown>));
    }));
    return out;
  },
};

import { dedupeImages } from "../_shared/images.ts";
import { variantsFromEbayGroup, type NormalizedVariant } from "../_shared/variants.ts";

const DAY = 86_400_000;
export interface EbayDetails {
  images: string[];
  shipping: { cost: number | null; daysMin: number | null; daysMax: number | null } | null;
  groupHref: string | null;
}

/** Browse API getItem: תמונות (ראשית + נוספות), משלוח ליעד IL, וקישור לקבוצת וריאציות. */
export function parseEbayDetails(json: Record<string, unknown>, now = Date.now()): EbayDetails {
  const img = (o: unknown) => ((o as Record<string, unknown> | undefined)?.["imageUrl"] as string | undefined) ?? null;
  const extra = Array.isArray(json["additionalImages"]) ? (json["additionalImages"] as unknown[]).map(img) : [];
  const opt = (json["shippingOptions"] as Record<string, unknown>[] | undefined)?.[0];
  const cost = opt?.["shippingCost"] as Record<string, unknown> | undefined;
  const costNum = cost && String(cost["currency"]).toUpperCase() === "ILS" && Number.isFinite(Number(cost["value"])) && Number(cost["value"]) >= 0 ? Number(cost["value"]) : null;
  const toDays = (v: unknown) => { const t = typeof v === "string" ? Date.parse(v) : NaN; return Number.isFinite(t) ? Math.max(0, Math.ceil((t - now) / DAY)) : null; };
  const daysMin = opt ? toDays(opt["minEstimatedDeliveryDate"]) : null, daysMax = opt ? toDays(opt["maxEstimatedDeliveryDate"]) : null;
  const href = typeof json["itemGroupHref"] === "string" && /^https:\/\/api\.ebay\.com\/buy\/browse\/v1\/item\/get_items_by_item_group\?/.test(json["itemGroupHref"]) ? json["itemGroupHref"] : null;
  return {
    images: dedupeImages([img(json["image"]), ...extra]),
    shipping: costNum !== null || daysMin !== null || daysMax !== null ? { cost: costNum, daysMin, daysMax } : null,
    groupHref: href,
  };
}

async function token(env: (n: string) => string | undefined, fetchImpl: typeof fetch): Promise<string> {
  const res = await fetchImpl("https://api.ebay.com/identity/v1/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${btoa(`${env("EBAY_APP_ID")!}:${env("EBAY_CERT_ID")!}`)}` },
    body: "grant_type=client_credentials&scope=" + encodeURIComponent("https://api.ebay.com/oauth/api_scope"),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error("PROVIDER_AUTH");
  const t = (await res.json()) as { access_token?: string };
  if (!t.access_token) throw new Error("PROVIDER_AUTH");
  return t.access_token;
}

export async function fetchEbay(env: (n: string) => string | undefined, fetchImpl: typeof fetch, ids: string[]): Promise<Map<string, EbayDetails & { variants: NormalizedVariant[] }>> {
  const out = new Map<string, EbayDetails & { variants: NormalizedVariant[] }>();
  if (!ids.length) return out;
  const bearer = await token(env, fetchImpl);
  const headers = { Authorization: `Bearer ${bearer}`, "X-EBAY-C-MARKETPLACE-ID": "EBAY_US", "X-EBAY-C-ENDUSERCTX": `${env("EBAY_CAMPAIGN_ID") && /^\d{5,20}$/.test(env("EBAY_CAMPAIGN_ID")!) ? `affiliateCampaignId=${env("EBAY_CAMPAIGN_ID")},` : ""}contextualLocation=${encodeURIComponent("country=IL")}` };
  for (const id of ids) {
    try {
      const res = await fetchImpl(`https://api.ebay.com/buy/browse/v1/item/${encodeURIComponent(id)}`, { headers, signal: AbortSignal.timeout(10000) });
      if (!res.ok) { await res.body?.cancel(); continue; }
      const d = parseEbayDetails((await res.json()) as Record<string, unknown>);
      let variants: NormalizedVariant[] = [];
      if (d.groupHref) {
        const g = await fetchImpl(d.groupHref, { headers, signal: AbortSignal.timeout(10000) });
        if (g.ok) variants = variantsFromEbayGroup((await g.json()) as Record<string, unknown>);
        else await g.body?.cancel();
      }
      out.set(id, { ...d, variants });
    } catch { /* פריט בודד נכשל: ממשיכים */ }
  }
  return out;
}

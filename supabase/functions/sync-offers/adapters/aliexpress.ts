import type { AdapterContext, LiveOffer, OfferRef, StoreAdapter, SyncResult } from "./types.ts";

const API_URL = "https://api-sg.aliexpress.com/sync";
const encoder = new TextEncoder();

/** חתימת AliExpress Open Platform (sha256). מועתק בכוונה כדי שהפונקציה תהיה עצמאית לפריסה. */
export async function sign(params: Record<string, string>, secret: string): Promise<string> {
  const base = Object.keys(params).filter((k) => k !== "sign" && params[k] !== "").sort().map((k) => k + params[k]).join("");
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(base)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v.replace(/[^\d.]/g, "")) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** ימי משלוח מהשדה ship_to_days (מספר או "7-12"). ערך לא הגיוני = אין נתון. */
export function shipDays(v: unknown): { min: number | null; max: number } | null {
  const m = String(v ?? "").match(/^\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\s*(?:days?)?\s*$/i);
  if (!m) return null;
  const a = Number(m[1]), b = m[2] ? Number(m[2]) : null;
  const min = b !== null ? Math.min(a, b) : null, max = b !== null ? Math.max(a, b) : a;
  return max >= 1 && max <= 120 ? { min, max } : null;
}

/** מפרש תשובת productdetail.get. מוצר שחזר ללא מחיר תקין נחשב לא זמין. */
export function parseDetails(json: Record<string, unknown>): Map<string, LiveOffer> {
  const dig = (o: unknown, ...p: string[]) => p.reduce<unknown>((x, k) => (x && typeof x === "object" ? (x as Record<string, unknown>)[k] : undefined), o);
  const list = dig(json, "aliexpress_affiliate_productdetail_get_response", "resp_result", "result", "products", "product");
  const rows = Array.isArray(list) ? list : list ? [list] : [];
  const out = new Map<string, LiveOffer>();
  for (const p of rows as Record<string, unknown>[]) {
    const id = String(p?.["product_id"] ?? "");
    if (!/^\d{8,20}$/.test(id)) continue;
    const price = num(p["target_sale_price"]);
    if (price === null) continue;
    const original = num(p["target_original_price"]);
    const days = shipDays(p["ship_to_days"]);
    out.set(id, { price, originalPrice: original !== null && original > price ? original : null, inStock: true, ...(days ? { shipping: { cost: null, daysMin: days.min, daysMax: days.max } } : {}) });
  }
  return out;
}

export const aliexpressAdapter: StoreAdapter = {
  store: "aliexpress",
  batchSize: 20,
  requiredSecrets: ["ALIEXPRESS_APP_KEY", "ALIEXPRESS_APP_SECRET"],
  async fetchLive(items: OfferRef[], ctx: AdapterContext): Promise<SyncResult> {
    const params: Record<string, string> = {
      app_key: ctx.env("ALIEXPRESS_APP_KEY")!,
      timestamp: String(Date.now()),
      sign_method: "sha256",
      method: "aliexpress.affiliate.productdetail.get",
      target_currency: "ILS",
      target_language: "EN",
      country: "IL",
      tracking_id: ctx.env("ALIEXPRESS_TRACKING_ID") || "petboutique",
      product_ids: items.map((i) => i.externalId).join(","),
    };
    params["sign"] = await sign(params, ctx.env("ALIEXPRESS_APP_SECRET")!);
    const res = await ctx.fetchImpl(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
      body: new URLSearchParams(params),
      signal: AbortSignal.timeout(12000),
    });
    // לא מעבירים הלאה הודעות של הספק (עלולות להכיל פרמטרים חתומים)
    if (!res.ok) throw new Error("PROVIDER_ERROR");
    const json = JSON.parse(await res.text()) as Record<string, unknown>;
    if (json["error_response"]) throw new Error("PROVIDER_ERROR");
    const live = parseDetails(json);
    const out: SyncResult = new Map();
    for (const i of items) out.set(i.externalId, live.get(i.externalId) ?? "missing");
    return out;
  },
};

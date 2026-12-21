import { finalize, httpsUrl, toNumber, type NormalizedProduct, type SearchContext, type StoreSearchAdapter } from "./types.ts";

const API_URL = "https://api-sg.aliexpress.com/sync";
const enc = new TextEncoder();

export async function signRequest(params: Record<string, string>, secret: string): Promise<string> {
  const base = Object.keys(params).filter((k) => k !== "sign" && params[k] !== "").sort().map((k) => k + params[k]).join("");
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(base))), (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

const dig = (o: unknown, ...p: string[]) => p.reduce<unknown>((x, k) => (x && typeof x === "object" ? (x as Record<string, unknown>)[k] : undefined), o);
const asRows = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v : v ? [v] : []).filter((r): r is Record<string, unknown> => !!r && typeof r === "object");

async function call(method: string, biz: Record<string, string>, ctx: SearchContext) {
  const params: Record<string, string> = { app_key: ctx.env("ALIEXPRESS_APP_KEY")!, timestamp: String(Date.now()), sign_method: "sha256", method, ...biz };
  params["sign"] = await signRequest(params, ctx.env("ALIEXPRESS_APP_SECRET")!);
  const res = await ctx.fetchImpl(API_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" }, body: new URLSearchParams(params), signal: ctx.signal });
  if (!res.ok) throw new Error("PROVIDER_ERROR");
  const json = JSON.parse(await res.text()) as Record<string, unknown>;
  if (json["error_response"]) throw new Error("PROVIDER_ERROR");
  return json;
}

/** פירוק product.query ללא קישורי שותפים (נוספים בנפרד דרך link.generate). */
export function parseQuery(json: Record<string, unknown>) {
  return asRows(dig(json, "aliexpress_affiliate_product_query_response", "resp_result", "result", "products", "product"))
    .filter((p) => /^\d{8,20}$/.test(String(p["product_id"])))
    .map((p) => ({
      id: String(p["product_id"]),
      title: String(p["product_title"] ?? ""),
      image: String(p["product_main_image_url"] ?? ""),
      price: toNumber(p["target_sale_price"]),
      original: toNumber(p["target_original_price"]),
      commission: toNumber(p["commission_rate"]),
      detailUrl: String(p["product_detail_url"] ?? ""),
    }));
}

export function parseLinks(json: Record<string, unknown>): Map<string, string> {
  const out = new Map<string, string>();
  for (const r of asRows(dig(json, "aliexpress_affiliate_link_generate_response", "resp_result", "result", "promotion_links", "promotion_link"))) {
    const id = String(r["source_value"] ?? "").match(/(\d{8,20})/)?.[1];
    const link = httpsUrl(r["promotion_link"]);
    if (id && link) out.set(id, link);
  }
  return out;
}

export const aliexpressAdapter: StoreSearchAdapter = {
  store: "aliexpress",
  requiredSecrets: ["ALIEXPRESS_APP_KEY", "ALIEXPRESS_APP_SECRET"],
  async search(query, ctx) {
    const tracking = ctx.env("ALIEXPRESS_TRACKING_ID") || "petboutique";
    const found = parseQuery(await call("aliexpress.affiliate.product.query", {
      keywords: query, page_no: "1", page_size: "20", target_currency: "ILS", target_language: "EN", ship_to_country: "IL", tracking_id: tracking,
    }, ctx));
    if (!found.length) return [];
    const links = parseLinks(await call("aliexpress.affiliate.link.generate", {
      tracking_id: tracking, promotion_link_type: "0", source_values: found.map((p) => p.detailUrl).join(","),
    }, ctx));
    return finalize(found.map((p): NormalizedProduct => ({
      store: "aliexpress", external_product_id: p.id, title: p.title, image_url: p.image, price: p.price, currency: "ILS",
      original_price: p.original, commission_rate: p.commission, in_stock: true, affiliate_url: links.get(p.id) ?? "", ean_upc_sku: null,
    })));
  },
};

// לוגיקה טהורה (בלי Deno ובלי רשת) כדי שאפשר יהיה לבדוק אותה בנפרד.

export const API_URL = "https://api-sg.aliexpress.com/sync";

const encoder = new TextEncoder();

/** חתימת AliExpress Open Platform (sign_method=sha256): HMAC-SHA256 על name+value ממוינים, באותיות גדולות. */
export async function signRequest(params: Record<string, string>, secret: string): Promise<string> {
  const base = Object.keys(params)
    .filter((k) => k !== "sign" && params[k] !== "")
    .sort()
    .map((k) => k + params[k])
    .join("");
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(base)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export interface Credentials {
  appKey: string;
  appSecret: string;
}

// Never propagate provider messages: they may contain signed request parameters.
export class AliExpressError extends Error {
  constructor(public code: "PROVIDER_AUTH" | "PROVIDER_ERROR" | "NOT_FOUND") {
    super(code);
  }
}

export async function callAliExpress(
  creds: Credentials,
  method: string,
  businessParams: Record<string, string>,
  fetchImpl: typeof fetch = fetch,
  now: () => number = Date.now,
): Promise<Record<string, unknown>> {
  const params: Record<string, string> = {
    app_key: creds.appKey,
    timestamp: String(now()),
    sign_method: "sha256",
    method,
    ...businessParams,
  };
  params["sign"] = await signRequest(params, creds.appSecret);

  const res = await fetchImpl(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(12000),
  });
  const text = await res.text();
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(text);
  } catch {
    throw new AliExpressError("PROVIDER_ERROR");
  }
  if (typeof json["error_response"] === "object" && json["error_response"]) {
    const e = json["error_response"] as { code?: string | number };
    throw new AliExpressError(["InvalidAppKey", "InvalidSignature", "IncompleteSignature", "InvalidAccessToken"].includes(String(e.code)) ? "PROVIDER_AUTH" : "PROVIDER_ERROR");
  }
  if (!res.ok || (json["code"] !== undefined && String(json["code"]) !== "0")) {
    throw new AliExpressError("PROVIDER_ERROR");
  }
  for (const value of Object.values(json)) {
    const result = dig(value, "resp_result");
    if (result && typeof result === "object") {
      const response = result as Record<string, unknown>;
      if (response["resp_code"] !== undefined && !["0", "200"].includes(String(response["resp_code"]))) throw new AliExpressError("PROVIDER_ERROR");
    }
  }
  return json;
}

const ALIEXPRESS_HOST = /(^|\.)aliexpress\.(com|us|ru)$/i;
export const isAliExpressHost = (host: string) => ALIEXPRESS_HOST.test(host);

/** מחלץ מזהה מוצר מ-URL רגיל או ממזהה נקי. מחזיר null אם צריך לפתור קישור קצר. */
export function extractProductId(input: string): string | null {
  const text = input.trim();
  if (/^\d{8,20}$/.test(text)) return text;
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !isAliExpressHost(url.hostname) || url.username || url.password) return null;
  const fromPath = url.pathname.match(/\/(?:item|i)\/(\d{8,20})(?:\.html)?/);
  if (fromPath) return fromPath[1]!;
  const fromQuery = url.searchParams.get("productId") ?? url.searchParams.get("product_id");
  return fromQuery && /^\d{8,20}$/.test(fromQuery) ? fromQuery : null;
}

/** פותר קישורים קצרים (a.aliexpress.com/_xxx). עוקב רק אחרי דומיינים של AliExpress, עד 4 הפניות. */
export async function resolveProductId(input: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const direct = extractProductId(input);
  if (direct) return direct;

  let current: URL;
  try {
    current = new URL(input.trim());
  } catch {
    throw new Error("הקלט אינו קישור או מזהה מוצר תקין");
  }
  for (let hop = 0; hop < 4; hop++) {
    if (current.protocol !== "https:" || !isAliExpressHost(current.hostname)) {
      throw new Error("הקישור חייב להיות מדומיין של AliExpress");
    }
    const res = await fetchImpl(current, { redirect: "manual", signal: AbortSignal.timeout(8000) });
    const location = res.headers.get("location");
    if (!location) break;
    current = new URL(location, current);
    const id = extractProductId(current.toString());
    if (id) return id;
  }
  throw new Error("לא הצלחתי למצוא מזהה מוצר בקישור");
}

export interface ImportedProduct {
  aliexpressProductId: string;
  title: string;
  price: number | null;
  originalPrice: number | null;
  imageUrl: string;
  affiliateLink: string;
  rating: number | null;
  sourceCategory: string | null;
}

const num = (v: unknown): number | null => {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/[^\d.\-]/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : null;
};

/** "94.5%" -> 4.7 (סולם 0-5). */
export function ratingFromPercent(v: unknown): number | null {
  const n = num(v);
  return n === null || n > 100 ? null : Math.round((n / 20) * 10) / 10;
}

const dig = (obj: unknown, ...path: string[]): unknown =>
  path.reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);

export function parseProductDetail(json: Record<string, unknown>): Omit<ImportedProduct, "affiliateLink"> & { detailUrl: string } {
  const list = dig(json, "aliexpress_affiliate_productdetail_get_response", "resp_result", "result", "products", "product");
  const product = (Array.isArray(list) ? list[0] : list) as Record<string, unknown> | undefined;
  if (!product || typeof product !== "object") throw new AliExpressError("NOT_FOUND");
  return parseProduct(product);
}

function parseProduct(product: Record<string, unknown>): Omit<ImportedProduct, "affiliateLink"> & { detailUrl: string } {
  const price = num(product["target_sale_price"]);
  const original = num(product["target_original_price"]);
  return {
    aliexpressProductId: String(product["product_id"]),
    title: String(product["product_title"] ?? ""),
    price,
    originalPrice: original !== null && price !== null && original > price ? original : null,
    imageUrl: httpsUrl(product["product_main_image_url"]),
    rating: ratingFromPercent(product["evaluate_rate"]),
    sourceCategory: (product["second_level_category_name"] ?? product["first_level_category_name"] ?? null) as string | null,
    detailUrl: `https://www.aliexpress.com/item/${String(product["product_id"])}.html`,
  };
}

export function parsePromotionLink(json: Record<string, unknown>): string | null {
  const list = dig(json, "aliexpress_affiliate_link_generate_response", "resp_result", "result", "promotion_links", "promotion_link");
  const first = (Array.isArray(list) ? list[0] : list) as Record<string, unknown> | undefined;
  const link = first?.["promotion_link"];
  return affiliateUrl(link);
}

function httpsUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  try { const url = new URL(value); return url.protocol === "https:" && !url.username && !url.password ? url.href : ""; } catch { return ""; }
}

function affiliateUrl(value: unknown): string | null {
  const link = httpsUrl(value);
  return link && isAliExpressHost(new URL(link).hostname) ? link : null;
}

export function parseProductQuery(json: Record<string, unknown>) {
  const result = dig(json, "aliexpress_affiliate_product_query_response", "resp_result", "result");
  const list = dig(result, "products", "product");
  const rows = Array.isArray(list) ? list : list ? [list] : [];
  return {
    products: rows.filter((p): p is Record<string, unknown> => !!p && typeof p === "object" && /^\d{8,20}$/.test(String(p["product_id"]))).slice(0, 20).map(parseProduct),
    total: Math.max(0, num(dig(result, "total_record_count")) ?? 0),
  };
}

export function parsePromotionLinks(json: Record<string, unknown>): Map<string, string> {
  const list = dig(json, "aliexpress_affiliate_link_generate_response", "resp_result", "result", "promotion_links", "promotion_link");
  const rows = Array.isArray(list) ? list : list ? [list] : [];
  const links = new Map<string, string>();
  for (const row of rows) {
    const id = typeof row?.source_value === "string" ? extractProductId(row.source_value) : null;
    const link = affiliateUrl(row?.promotion_link);
    if (id && link) links.set(id, link);
  }
  return links;
}

export function parseInput(body: Record<string, unknown>) {
  const action = body["action"] ?? "import";
  if (!["import", "detail", "query"].includes(String(action))) throw new Error("INVALID_INPUT");
  if (action === "query") {
    const keywords = typeof body["keywords"] === "string" ? body["keywords"].trim() : "";
    const page = body["page"] === undefined ? 1 : Number(body["page"]);
    if (keywords.length < 2 || keywords.length > 120 || !Number.isInteger(page) || page < 1 || page > 20) throw new Error("INVALID_INPUT");
    return { action: "query" as const, keywords, page };
  }
  const input = typeof body["input"] === "string" ? body["input"].trim() : "";
  if (!input || input.length > 2000 || (action === "detail" && !/^\d{8,20}$/.test(input))) throw new Error("INVALID_INPUT");
  return { action: action as "import" | "detail", input };
}

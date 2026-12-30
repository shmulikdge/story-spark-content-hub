// לוגיקה טהורה (בלי Deno ובלי רשת) כדי שאפשר יהיה לבדוק אותה בנפרד.
import { buildColorVariants, type ColorVariant } from "./colors.ts";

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
  if (res.status === 404) throw new AliExpressError("NOT_FOUND");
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
      const respCode = response["resp_code"];
      if (String(respCode) === "404") throw new AliExpressError("NOT_FOUND");
      if (respCode !== undefined && !["0", "200"].includes(String(respCode))) throw new AliExpressError("PROVIDER_ERROR");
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
  /** מספר הזמנות אחרון כפי ש-AliExpress מדווח (lastest_volume). */
  orders: number | null;
  colorVariants: ColorVariant[];
  /** תמונות נוספות של המוצר (product_small_image_urls), https בלבד, ללא כפילויות. */
  galleryImages: string[];
  videoUrl: string;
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

const COLOR_NAME_KEY = /^(sku_)?(property_|attr_)?name$/i;
const COLOR_VALUE_KEY = /^(sku_)?(property_|attr_)?value(_definition_name)?$/i;
const COLOR_IMAGE_KEY = /image/i;

/**
 * ניסיון הגנתי לחלץ וריאציות צבע מכל מבנה ש-AliExpress מחזיר (שמות השדות משתנים בין שיטות API).
 * מחפש אובייקטים עם שם מאפיין "Color"/"Colour"/"צבע" וערך. אם אין כאלה, מחזיר רשימה ריקה.
 */
export function extractColorVariants(product: Record<string, unknown>): ColorVariant[] {
  const entries: Array<[string, string | undefined]> = [];
  let budget = 800;
  const walk = (node: unknown, depth: number) => {
    if (!node || typeof node !== "object" || depth > 6 || budget-- <= 0) return;
    if (Array.isArray(node)) return node.forEach((n) => walk(n, depth + 1));
    const obj = node as Record<string, unknown>;
    const nameKey = Object.keys(obj).find((k) => COLOR_NAME_KEY.test(k) && typeof obj[k] === "string" && /^(colou?r|צבע)s?$/i.test((obj[k] as string).trim()));
    const valueKey = Object.keys(obj).find((k) => COLOR_VALUE_KEY.test(k) && typeof obj[k] === "string" && (obj[k] as string).trim());
    if (nameKey && valueKey) {
      const imageKey = Object.keys(obj).find((k) => COLOR_IMAGE_KEY.test(k) && httpsUrl(obj[k]));
      entries.push([obj[valueKey] as string, imageKey ? httpsUrl(obj[imageKey]) : undefined]);
    }
    for (const v of Object.values(obj)) walk(v, depth + 1);
  };
  walk(product, 0);
  return buildColorVariants(entries);
}

/** תמונות גלריה: מבנה AliExpress הוא {string: [...]} או מערך. מחזיר רק כתובות https, עד 12. */
export function extractGallery(product: Record<string, unknown>, main = ""): string[] {
  const raw = product["product_small_image_urls"];
  const list = Array.isArray(raw) ? raw : (raw && typeof raw === "object" ? (raw as Record<string, unknown>)["string"] : undefined);
  const urls = (Array.isArray(list) ? list : typeof list === "string" ? [list] : []).map(httpsUrl).filter(Boolean);
  return [...new Set([main, ...urls].filter(Boolean))].slice(0, 12);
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
    orders: num(product["lastest_volume"]),
    colorVariants: extractColorVariants(product),
    galleryImages: extractGallery(product, httpsUrl(product["product_main_image_url"])),
    videoUrl: httpsUrl(product["product_video_url"]),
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

/** כל המוצרים שחזרו מ-productdetail.get (גם בבקשה מרוכזת). מוצרים שחסרים בתשובה אינם זמינים. */
export function parseProductDetails(json: Record<string, unknown>) {
  const list = dig(json, "aliexpress_affiliate_productdetail_get_response", "resp_result", "result", "products", "product");
  const rows = Array.isArray(list) ? list : list ? [list] : [];
  return rows
    .filter((p): p is Record<string, unknown> => !!p && typeof p === "object" && /^\d{8,20}$/.test(String(p["product_id"])))
    .map(parseProduct);
}

export function parseProductQuery(json: Record<string, unknown>, limit = 20) {
  const result = dig(json, "aliexpress_affiliate_product_query_response", "resp_result", "result");
  const list = dig(result, "products", "product");
  const rows = Array.isArray(list) ? list : list ? [list] : [];
  return {
    products: rows.filter((p): p is Record<string, unknown> => !!p && typeof p === "object" && /^\d{8,20}$/.test(String(p["product_id"]))).slice(0, limit).map(parseProduct),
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

export const EMPTY_PETS = ["birds", "rodents", "fish"] as const;
export type EmptyPet = (typeof EMPTY_PETS)[number];

export function parseInput(body: Record<string, unknown>) {
  const action = body["action"] ?? "import";
  if (!["import", "detail", "query", "cleanup", "import_empty", "import_premium", "analyze_attributes"].includes(String(action))) throw new Error("INVALID_INPUT");
  if (action === "cleanup") return { action: "cleanup" as const };
  if (action === "analyze_attributes") {
    const after = body["after"] === undefined || body["after"] === null ? null : String(body["after"]);
    const category = body["category"] === undefined || body["category"] === null ? null : String(body["category"]);
    const limit = body["limit"] === undefined ? 3 : Number(body["limit"]);
    if ((after !== null && !/^[0-9a-f-]{36}$/i.test(after)) || (category !== null && !/^[a-z-]{2,40}$/.test(category)) || !Number.isInteger(limit) || limit < 1 || limit > 4) throw new Error("INVALID_INPUT");
    return { action: "analyze_attributes" as const, after, category, limit };
  }
  if (action === "import_empty") {
    const raw = body["pets"] === undefined ? [...EMPTY_PETS] : body["pets"];
    if (!Array.isArray(raw) || !raw.length || raw.some((p) => !(EMPTY_PETS as readonly unknown[]).includes(p))) throw new Error("INVALID_INPUT");
    const from = body["from"] === undefined ? 0 : Number(body["from"]);
    if (!Number.isInteger(from) || from < 0 || from > 100) throw new Error("INVALID_INPUT");
    return { action: "import_empty" as const, pets: [...new Set(raw)] as EmptyPet[], from };
  }
  if (action === "import_premium") {
    const topics = Array.isArray(body["topics"]) ? body["topics"] : [];
    if (!topics.length || topics.length > 20 || topics.some((t) => typeof t !== "string" || !/^[a-z-]{2,30}$/.test(t))) throw new Error("INVALID_INPUT");
    const minPriceUsd = body["minPriceUsd"] === undefined ? 40 : Number(body["minPriceUsd"]);
    const from = body["from"] === undefined ? 0 : Number(body["from"]);
    if (!Number.isFinite(minPriceUsd) || minPriceUsd < 0 || minPriceUsd > 2000 || !Number.isInteger(from) || from < 0 || from > 100) throw new Error("INVALID_INPUT");
    return { action: "import_premium" as const, topics: [...new Set(topics as string[])], minPriceUsd, from };
  }
  if (action === "query") {
    const keywords = typeof body["keywords"] === "string" ? body["keywords"].trim() : "";
    const page = body["page"] === undefined ? 1 : Number(body["page"]);
    if (keywords.length < 2 || keywords.length > 120 || !Number.isInteger(page) || page < 1 || page > 20) throw new Error("INVALID_INPUT");
    const lang = body["lang"] === "HE" ? "HE" : "EN";
    return { action: "query" as const, keywords, page, lang: lang as "HE" | "EN" };
  }
  const input = typeof body["input"] === "string" ? body["input"].trim() : "";
  if (!input || input.length > 2000 || (action === "detail" && !/^\d{8,20}$/.test(input))) throw new Error("INVALID_INPUT");
  return { action: action as "import" | "detail", input, lang: (body["lang"] === "HE" ? "HE" : "EN") as "HE" | "EN" };
}

/** תרגום כותרת מוצר לעברית (נקודת הקצה הציבורית של Google Translate, ללא מפתח). נכשל בשקט ומחזיר את המקור. */
export async function translateToHebrew(text: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  if (!text || /[\u0590-\u05FF]/.test(text)) return text;
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=iw&dt=t&q=${encodeURIComponent(text.slice(0, 300))}`;
    const res = await fetchImpl(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return text;
    const data = (await res.json()) as unknown;
    const parts = Array.isArray(data) && Array.isArray(data[0]) ? (data[0] as unknown[]) : [];
    const out = parts.map((x) => (Array.isArray(x) && typeof x[0] === "string" ? x[0] : "")).join("").trim();
    return out || text;
  } catch {
    return text;
  }
}

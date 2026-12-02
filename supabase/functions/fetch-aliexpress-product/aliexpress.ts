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
  });
  const text = await res.text();
  let json: Record<string, unknown>;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`AliExpress החזיר תשובה לא תקינה (HTTP ${res.status})`);
  }
  if (typeof json["error_response"] === "object" && json["error_response"]) {
    const e = json["error_response"] as { msg?: string; code?: string | number };
    throw new Error(`AliExpress: ${e.msg ?? "שגיאה"} (${e.code ?? "?"})`);
  }
  if (typeof json["code"] === "string" && json["code"] !== "0" && !json["code"].startsWith("0")) {
    throw new Error(`AliExpress: ${String(json["message"] ?? json["msg"] ?? "שגיאה")} (${json["code"]})`);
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
    const res = await fetchImpl(current, { redirect: "manual" });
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
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? n : null;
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
  if (!product) throw new Error("המוצר לא נמצא בתוכנית השותפים (ייתכן שאינו כשיר לעמלה)");
  const price = num(product["target_sale_price"]);
  const original = num(product["target_original_price"]);
  return {
    aliexpressProductId: String(product["product_id"]),
    title: String(product["product_title"] ?? ""),
    price,
    originalPrice: original !== null && price !== null && original > price ? original : null,
    imageUrl: String(product["product_main_image_url"] ?? ""),
    rating: ratingFromPercent(product["evaluate_rate"]),
    sourceCategory: (product["second_level_category_name"] ?? product["first_level_category_name"] ?? null) as string | null,
    detailUrl: String(product["product_detail_url"] ?? ""),
  };
}

export function parsePromotionLink(json: Record<string, unknown>): string | null {
  const list = dig(json, "aliexpress_affiliate_link_generate_response", "resp_result", "result", "promotion_links", "promotion_link");
  const first = (Array.isArray(list) ? list[0] : list) as Record<string, unknown> | undefined;
  const link = first?.["promotion_link"];
  return typeof link === "string" && link.startsWith("https://") ? link : null;
}

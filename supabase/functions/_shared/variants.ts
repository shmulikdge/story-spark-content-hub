// וריאנטים מנורמלים מתשובת API של חנות. מחזיר רק וריאנטים שיש להם לפחות מאפיין אחד (צבע/גודל/דגם), מחיר הגיוני או מלאי.

export interface NormalizedVariant {
  color?: string; size?: string; type?: string;
  sku?: string; imageUrl?: string; price?: number | null; stock?: number | null; inStock?: boolean;
  /** קישור שותפים לווריאנט. חסר = הקישור הכללי של המוצר (הבחירה בפועל בעמוד החנות). */
  affiliateUrl?: string;
}

const str = (v: unknown, max = 60) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);
const httpsImg = (v: unknown) => (typeof v === "string" && /^https:\/\//i.test(v.trim()) ? v.trim() : undefined);
const COLOR_KEY = /^(colou?r|צבע)$/i, SIZE_KEY = /^(size|גודל|מידה)$/i, TYPE_KEY = /^(model|type|style|דגם|סוג|style name)$/i;

/** eBay getItemsByItemGroup: items[] עם localizedAspects [{name,value}], price, image, estimatedAvailabilities. */
export function variantsFromEbayGroup(json: Record<string, unknown>): NormalizedVariant[] {
  const items = Array.isArray(json["items"]) ? (json["items"] as Record<string, unknown>[]) : [];
  return normalizeVariants(items.map((i) => {
    const aspects = Array.isArray(i["localizedAspects"]) ? (i["localizedAspects"] as Record<string, unknown>[]) : [];
    const get = (re: RegExp) => aspects.find((a) => re.test(String(a["name"] ?? "")))?.["value"];
    const p = i["price"] as Record<string, unknown> | undefined;
    const avail = (i["estimatedAvailabilities"] as Record<string, unknown>[] | undefined)?.[0];
    const qty = avail && typeof avail["estimatedRemainingQuantity"] === "number" ? (avail["estimatedRemainingQuantity"] as number) : null;
    return {
      color: get(COLOR_KEY), size: get(SIZE_KEY), type: get(TYPE_KEY), sku: i["itemId"],
      imageUrl: (i["image"] as Record<string, unknown> | undefined)?.["imageUrl"],
      price: p && String(p["currency"]).toUpperCase() === "ILS" ? Number(p["value"]) : null,
      stock: qty, inStock: avail ? avail["estimatedAvailabilityStatus"] !== "OUT_OF_STOCK" : undefined,
      affiliateUrl: i["itemAffiliateWebUrl"],
    };
  }));
}

/** נרמול גנרי של וריאנטים גולמיים (כל ספק). ללא כפילויות לפי (צבע,גודל,דגם,מק"ט). */
export function normalizeVariants(raw: unknown[], max = 60): NormalizedVariant[] {
  const out: NormalizedVariant[] = [];
  const seen = new Set<string>();
  for (const r of raw) {
    if (!r || typeof r !== "object") continue;
    const o = r as Record<string, unknown>;
    const v: NormalizedVariant = {};
    const color = str(o["color"]), size = str(o["size"]), type = str(o["type"]) ?? str(o["model"]);
    if (color) v.color = color; if (size) v.size = size; if (type) v.type = type;
    const sku = str(o["sku"], 80); if (sku) v.sku = sku;
    const img = httpsImg(o["imageUrl"] ?? o["image_url"]); if (img) v.imageUrl = img;
    const price = typeof o["price"] === "number" && Number.isFinite(o["price"]) && o["price"] >= 0 ? (o["price"] as number) : null;
    if (price !== null) v.price = price;
    const stock = typeof o["stock"] === "number" && Number.isFinite(o["stock"]) && o["stock"] >= 0 ? Math.floor(o["stock"] as number) : null;
    if (stock !== null) v.stock = stock;
    if (typeof o["inStock"] === "boolean") v.inStock = o["inStock"]; else if (stock !== null) v.inStock = stock > 0;
    const url = httpsImg(o["affiliateUrl"] ?? o["affiliate_url"]); if (url) v.affiliateUrl = url;
    if (!v.color && !v.size && !v.type) continue; // בלי מאפיין לבחירה אין טעם בבורר
    const key = [v.color, v.size, v.type, v.sku].join("|").toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key); out.push(v);
    if (out.length >= max) break;
  }
  return out;
}

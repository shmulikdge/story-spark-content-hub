import { CATEGORIES, PETS } from "@/data/taxonomy";
import type { Offer, PriceSource } from "@/lib/offers";
import type { Product } from "@/types/product";

/** עמודות הקובץ. שורה אחת לכל הצעה; מוצר בלי הצעות מקבל שורה עם store ריק. */
export const CSV_COLUMNS = [
  "product_id", "title", "category", "subcategory", "pet_types", "image_url", "description", "best_for", "pros", "cons",
  "summary_he", "is_active", "store", "affiliate_url", "price", "original_price", "price_source", "in_stock", "external_product_id", "ean_upc_sku",
] as const;
export type CsvColumn = (typeof CSV_COLUMNS)[number];
export type CsvRow = Record<CsvColumn, string>;

const needsQuote = /[",\n\r]/;
const esc = (v: string) => (needsQuote.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
/** מונע הזרקת נוסחאות כשפותחים באקסל (=, +, -, @ בתחילת תא). */
const safeCell = (v: string) => (/^[=+\-@\t\r]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v) ? `'${v}` : v);

export function toCsv(rows: CsvRow[]): string {
  const lines = [CSV_COLUMNS.join(",")];
  for (const r of rows) lines.push(CSV_COLUMNS.map((c) => esc(safeCell(r[c] ?? ""))).join(","));
  return `\uFEFF${lines.join("\r\n")}\r\n`; // BOM כדי שאקסל יזהה UTF-8 ועברית
}

/** מפענח CSV (RFC 4180): מרכאות, פסיקים ושורות חדשות בתוך תאים, BOM. */
export function parseCsv(text: string, delimiter = ","): string[][] {
  const src = text.replace(/^\uFEFF/, "");
  const out: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (q) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; } else q = false;
      } else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === delimiter) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      if (row.some((c) => c !== "")) out.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c !== "")) out.push(row);
  return out;
}

export function csvToRows(text: string): { rows: CsvRow[]; missing: string[] } {
  const [head, ...body] = parseCsv(text);
  if (!head) return { rows: [], missing: [...CSV_COLUMNS] };
  const idx = head.map((h) => h.trim().toLowerCase());
  const required: CsvColumn[] = ["title", "affiliate_url"];
  const missing = required.filter((c) => !idx.includes(c));
  const rows = body.map((cells) => {
    const r = Object.fromEntries(CSV_COLUMNS.map((c) => [c, (cells[idx.indexOf(c)] ?? "").trim()])) as CsvRow;
    return r;
  });
  return { rows, missing };
}

export function exportRows(products: Product[], offersByProduct: Map<string, Offer[]>): CsvRow[] {
  const out: CsvRow[] = [];
  for (const p of products) {
    const base = {
      product_id: p.id, title: p.title, category: p.category, subcategory: p.subcategory, pet_types: p.petTypes.join(";"),
      image_url: p.imageUrl, description: p.description, best_for: p.bestFor ?? "", pros: (p.pros ?? []).join("|"), cons: (p.cons ?? []).join("|"),
      summary_he: p.summaryHe ?? "", is_active: p.isActive ? "1" : "0",
    };
    const offers = offersByProduct.get(p.id) ?? [];
    if (!offers.length) {
      out.push({ ...base, store: p.source, affiliate_url: p.affiliateLink, price: p.price?.toString() ?? "", original_price: p.originalPrice?.toString() ?? "", price_source: p.price === null ? "check_on_store" : "manual", in_stock: "1", external_product_id: p.aliexpressProductId ?? "", ean_upc_sku: p.eanUpcSku ?? "" });
    } else {
      for (const o of offers) {
        out.push({ ...base, store: o.store, affiliate_url: o.affiliateUrl, price: o.price?.toString() ?? "", original_price: o.originalPrice?.toString() ?? "", price_source: o.priceSource, in_stock: o.inStock ? "1" : "0", external_product_id: o.externalProductId ?? "", ean_upc_sku: p.eanUpcSku ?? "" });
      }
    }
  }
  return out;
}

export function templateRows(): CsvRow[] {
  const blank = Object.fromEntries(CSV_COLUMNS.map((c) => [c, ""])) as CsvRow;
  return [{ ...blank, title: "מיטה אורטופדית לכלב", category: "beds", subcategory: "beds", pet_types: "dogs", best_for: "כלבים בינוניים", pros: "רחיץ|עמיד", cons: "תופס מקום", is_active: "1", store: "aliexpress", affiliate_url: "https://s.click.aliexpress.com/e/_example", price: "89.9", price_source: "manual", in_stock: "1" }];
}

/** מפתח השוואה לכותרות: אותיות קטנות, בלי פיסוק ורווחים כפולים. */
export const normTitle = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

const hostPath = (u: string) => {
  try { const x = new URL(u); return `${x.hostname.replace(/^www\./, "")}${x.pathname}`.replace(/\/$/, ""); } catch { return u.trim(); }
};

export type DuplicateReason = "id" | "aliexpress_id" | "sku" | "affiliate_url" | "title";
/** מחפש מוצר קיים שזהה למועמד: לפי מזהה, מזהה AliExpress, קישור או כותרת זהה. */
export function findDuplicate(c: { id?: string; externalId?: string | null; sku?: string | null; affiliateUrl?: string; title?: string }, existing: Product[], offersByProduct?: Map<string, Offer[]>): { product: Product; reason: DuplicateReason } | null {
  if (c.id) { const p = existing.find((e) => e.id === c.id); if (p) return { product: p, reason: "id" }; }
  if (c.externalId) { const p = existing.find((e) => e.aliexpressProductId === c.externalId || offersByProduct?.get(e.id)?.some((o) => o.externalProductId === c.externalId)); if (p) return { product: p, reason: "aliexpress_id" }; }
  if (c.sku) { const k = c.sku.toLowerCase(); const p = existing.find((e) => e.eanUpcSku?.toLowerCase() === k); if (p) return { product: p, reason: "sku" }; }
  if (c.affiliateUrl) {
    const k = hostPath(c.affiliateUrl);
    const p = existing.find((e) => hostPath(e.affiliateLink) === k || offersByProduct?.get(e.id)?.some((o) => hostPath(o.affiliateUrl) === k));
    if (p) return { product: p, reason: "affiliate_url" };
  }
  if (c.title) { const t = normTitle(c.title); if (t.length > 8) { const p = existing.find((e) => normTitle(e.title) === t); if (p) return { product: p, reason: "title" }; } }
  return null;
}

export interface ImportPlanItem {
  key: string;
  title: string;
  existing: Product | null;
  reason: DuplicateReason | null;
  rows: CsvRow[];
  errors: string[];
}

const isHttps = (u: string) => /^https:\/\//i.test(u);
const parseNum = (v: string) => (v === "" ? null : Number(v.replace(",", ".")));
const bool = (v: string, d = true) => (v === "" ? d : !/^(0|false|no|לא)$/i.test(v));

/** מקבץ שורות למוצרים (לפי product_id, אחרת לפי כותרת) ומתאים לכל מוצר קיים. לא כותב דבר. */
export function planImport(rows: CsvRow[], existing: Product[]): ImportPlanItem[] {
  const groups = new Map<string, CsvRow[]>();
  for (const r of rows) {
    const k = r.product_id || `t:${normTitle(r.title)}`;
    groups.set(k, [...(groups.get(k) ?? []), r]);
  }
  return [...groups.entries()].map(([key, rs]) => {
    const first = rs[0];
    const match = findDuplicate({ id: first.product_id, externalId: first.external_product_id, sku: first.ean_upc_sku, affiliateUrl: first.affiliate_url, title: first.title }, existing);
    const errors: string[] = [];
    if (!first.title && !match) errors.push("חסרה כותרת");
    const stores = new Set<string>();
    for (const r of rs) {
      if (r.affiliate_url && !isHttps(r.affiliate_url)) errors.push(`קישור לא תקין: ${r.affiliate_url.slice(0, 40)}`);
      if (!r.affiliate_url && !match) errors.push("חסר קישור שותפים");
      if (r.store) { if (stores.has(r.store)) errors.push(`חנות כפולה: ${r.store}`); stores.add(r.store); }
      if (r.price && !Number.isFinite(parseNum(r.price))) errors.push(`מחיר לא תקין: ${r.price}`);
      if (r.price_source && !["api_sync", "manual", "check_on_store"].includes(r.price_source)) errors.push(`מקור מחיר לא תקין: ${r.price_source}`);
    }
    if (first.category && !CATEGORIES.some((c) => c.id === first.category)) errors.push(`קטגוריה לא מוכרת: ${first.category}`);
    const pets = first.pet_types ? first.pet_types.split(";").map((x) => x.trim()).filter(Boolean) : [];
    if (pets.some((p) => !PETS.some((x) => x.id === p))) errors.push(`סוג חיה לא מוכר: ${pets.join(";")}`);
    return { key, title: first.title || match?.product.title || "", existing: match?.product ?? null, reason: match?.reason ?? null, rows: rs, errors };
  });
}

export function rowToOffer(r: CsvRow): Offer | null {
  if (!r.store || !r.affiliate_url) return null;
  const ps = (r.price_source || (r.price ? "manual" : "check_on_store")) as PriceSource;
  return { store: r.store, externalProductId: r.external_product_id || null, affiliateUrl: r.affiliate_url, price: ps === "check_on_store" ? null : parseNum(r.price), currency: "ILS", originalPrice: parseNum(r.original_price), inStock: bool(r.in_stock), priceSource: ps, lastSyncedAt: null };
}

export { bool as csvBool, parseNum as csvNum };

/* ── מיפוי עמודות לקבצים חיצוניים (למשל ייצוא קטלוג מ-Impact) ───────────────── */

export type MapField = "title" | "store" | "price" | "affiliate_url" | "image_url" | "ean_upc_sku" | "original_price" | "description" | "external_product_id" | "category";
export const MAP_FIELDS: { id: MapField; label: string; required?: boolean }[] = [
  { id: "title", label: "כותרת", required: true },
  { id: "affiliate_url", label: "קישור (שותפים)", required: true },
  { id: "store", label: "חנות" },
  { id: "price", label: "מחיר" },
  { id: "original_price", label: "מחיר מקורי" },
  { id: "image_url", label: "תמונה" },
  { id: "ean_upc_sku", label: "מק\"ט / ברקוד" },
  { id: "external_product_id", label: "מזהה מוצר בחנות" },
  { id: "description", label: "תיאור" },
  { id: "category", label: "קטגוריה" },
];

const SYNONYMS: Record<MapField, string[]> = {
  title: ["title", "name", "product name", "productname", "item name", "goods_name", "goods name", "product title", "item_title", "listing title", "כותרת", "שם"],
  affiliate_url: ["affiliate_url", "affiliate_link", "url", "tracking url", "trackingurl", "link", "product url", "producturl", "deeplink", "item_url", "itemweburl", "goods_url", "goods url", "product link", "detail page url", "detailpageurl", "epn_url", "affiliate link", "קישור"],
  store: ["store", "merchant", "campaignname", "campaign name", "חנות"],
  price: ["price", "currentprice", "current price", "sale price", "saleprice", "current_price", "price.value", "sale_price", "מחיר"],
  original_price: ["original_price", "originalprice", "original price", "list price", "msrp"],
  image_url: ["image_url", "imageurl", "image url", "image", "image link", "image_link", "goods_image", "goods image", "image_url_1", "main image", "images.primary.large.url", "imageurl", "תמונה"],
  ean_upc_sku: ["ean_upc_sku", "gtin", "upc", "ean", "sku", "mpn", "barcode", "gtin13", "ברקוד"],
  external_product_id: ["external_product_id", "aliexpress_product_id", "catalogitemid", "catalog item id", "product id", "productid", "id", "item id", "item_id", "itemid", "goods_id", "goods id", "asin", "product_id"],
  description: ["description", "short description", "תיאור"],
  category: ["category", "קטגוריה"],
};

export type Mapping = Partial<Record<MapField, number>>;

/** ניחוש מיפוי לפי שמות עמודות נפוצים. כל עמודה משמשת לשדה אחד לכל היותר. */
export function guessMapping(headers: string[]): Mapping {
  const norm = headers.map((h) => h.trim().toLowerCase());
  const used = new Set<number>();
  const out: Mapping = {};
  for (const f of MAP_FIELDS) {
    for (const syn of SYNONYMS[f.id]) {
      const i = norm.findIndex((h, idx) => h === syn && !used.has(idx));
      if (i !== -1) { out[f.id] = i; used.add(i); break; }
    }
  }
  return out;
}

/** מיישם מיפוי: מחזיר שורות בפורמט הפנימי. חנות חסרה מקבלת ברירת מחדל; מזהה חסר נלקח מהמק"ט. */
export function applyMapping(table: string[][], mapping: Mapping, defaults: { store: string; knownStores?: Set<string>; currency?: string }): CsvRow[] {
  const [, ...body] = table;
  return body.map((cells) => {
    const get = (f: MapField) => (mapping[f] === undefined ? "" : (cells[mapping[f] as number] ?? "").trim());
    const r = Object.fromEntries(CSV_COLUMNS.map((c) => [c, ""])) as CsvRow;
    r.title = get("title");
    r.affiliate_url = get("affiliate_url");
    // חנות מהעמודה נשמרת רק אם היא מוכרת במערכת (מפתח זר); אחרת חנות ברירת המחדל
    const slug = get("store").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
    r.store = !defaults.knownStores || defaults.knownStores.has(slug) ? slug || defaults.store : defaults.store;
    r.price = get("price").replace(/[^\d.,]/g, "").replace(",", ".");
    r.original_price = get("original_price").replace(/[^\d.,]/g, "").replace(",", ".");
    r.image_url = get("image_url");
    r.ean_upc_sku = get("ean_upc_sku");
    r.external_product_id = get("external_product_id") || r.ean_upc_sku;
    r.description = get("description");
    const cat = get("category").toLowerCase();
    r.category = CATEGORIES.some((c) => c.id === cat) ? cat : "";
    // מחיר שאינו בשקלים לא מוצג באתר (לא מציגים דולרים כשקלים): הצעה "בדוק בחנות"
    if ((defaults.currency ?? "ILS") !== "ILS") { r.price = ""; r.original_price = ""; }
    r.price_source = r.price ? "manual" : "check_on_store";
    r.in_stock = "1";
    return r;
  }).filter((r) => r.title || r.affiliate_url);
}

/** מזהה את המטבע לפי תוכן עמודת המחיר ("12.50 USD", "$9", "₪39"). מחזיר undefined אם לא ברור. */
export function detectCurrency(table: string[][], priceCol: number | undefined): "ILS" | "USD" | "EUR" | "GBP" | undefined {
  if (priceCol === undefined) return undefined;
  const sample = table.slice(1, 40).map((r) => r[priceCol] ?? "").join(" ");
  if (/₪|\bILS\b|\bNIS\b|ש"ח/i.test(sample)) return "ILS";
  if (/\$|\bUSD\b/i.test(sample)) return "USD";
  if (/€|\bEUR\b/i.test(sample)) return "EUR";
  if (/£|\bGBP\b/i.test(sample)) return "GBP";
  return undefined;
}

/** מנחש חנות ברירת מחדל משם הקובץ, למשל "temu-products.xlsx" או "amazon_feed.csv". */
export function guessStoreFromFilename(name: string, known: string[]): string | undefined {
  const n = name.toLowerCase();
  return known.find((s) => n.includes(s));
}

import { finalize, toNumber, type NormalizedProduct, type StoreSearchAdapter } from "./types.ts";

const HOST = "webservices.amazon.com";
const REGION = "us-east-1";
const SERVICE = "ProductAdvertisingAPI";
const TARGET = "com.amazon.paapi5.v1.ProductAdvertisingAPIv1.SearchItems";

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
async function hmac(key: ArrayBuffer | Uint8Array, data: string): Promise<ArrayBuffer> {
  const k = await crypto.subtle.importKey("raw", key as BufferSource, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return crypto.subtle.sign("HMAC", k, enc.encode(data));
}

/** חתימת AWS Signature V4 ל-PA-API 5. מוחזרות הכותרות המלאות לבקשה. */
export async function signPaapi(body: string, accessKey: string, secretKey: string, now = new Date()): Promise<Record<string, string>> {
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = amzDate.slice(0, 8);
  const headers: Record<string, string> = {
    "content-encoding": "amz-1.0",
    "content-type": "application/json; charset=utf-8",
    host: HOST,
    "x-amz-date": amzDate,
    "x-amz-target": TARGET,
  };
  const names = Object.keys(headers).sort();
  const canonicalHeaders = names.map((n) => `${n}:${headers[n]}\n`).join("");
  const signedHeaders = names.join(";");
  const canonical = ["POST", "/paapi5/searchitems", "", canonicalHeaders, signedHeaders, await sha256(body)].join("\n");
  const scope = `${date}/${REGION}/${SERVICE}/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, await sha256(canonical)].join("\n");
  const kDate = await hmac(enc.encode(`AWS4${secretKey}`), date);
  const kRegion = await hmac(kDate, REGION);
  const kService = await hmac(kRegion, SERVICE);
  const kSigning = await hmac(kService, "aws4_request");
  const signature = hex(await hmac(kSigning, toSign));
  return { ...headers, Authorization: `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope}, SignedHeaders=${signedHeaders}, Signature=${signature}` };
}

type J = Record<string, unknown>;
const obj = (v: unknown): J => (v && typeof v === "object" ? (v as J) : {});

/** DetailPageURL ש-Amazon מחזירה כבר כולל את תג השותפים (tag=...). בלי תג לא מחזירים תוצאה. */
export function parseAmazon(json: J, partnerTag: string): NormalizedProduct[] {
  const items = Array.isArray(obj(json["SearchResult"])["Items"]) ? (obj(json["SearchResult"])["Items"] as J[]) : [];
  return finalize(items.map((i): NormalizedProduct => {
    const listing = (Array.isArray(obj(i["Offers"])["Listings"]) ? (obj(i["Offers"])["Listings"] as J[]) : [])[0] ?? {};
    const price = obj(listing["Price"]);
    const basis = obj(listing["SavingBasis"]);
    const eans = obj(obj(obj(i["ItemInfo"])["ExternalIds"])["EANs"])["DisplayValues"];
    const url = String(i["DetailPageURL"] ?? "");
    return {
      store: "amazon",
      external_product_id: String(i["ASIN"] ?? ""),
      title: String(obj(obj(i["ItemInfo"])["Title"])["DisplayValue"] ?? ""),
      image_url: String(obj(obj(obj(i["Images"])["Primary"])["Large"])["URL"] ?? ""),
      price: toNumber(price["Amount"]),
      currency: String(price["Currency"] ?? "USD").toUpperCase(),
      original_price: toNumber(basis["Amount"]),
      commission_rate: null,
      in_stock: obj(listing["Availability"])["Type"] !== "OutOfStock",
      affiliate_url: url.includes(`tag=${partnerTag}`) ? url : "",
      ean_upc_sku: Array.isArray(eans) && eans[0] ? String(eans[0]) : null,
    };
  }));
}

export const amazonAdapter: StoreSearchAdapter = {
  store: "amazon",
  requiredSecrets: ["AMAZON_ACCESS_KEY", "AMAZON_SECRET_KEY", "AMAZON_PARTNER_TAG"],
  async search(query, ctx) {
    const tag = ctx.env("AMAZON_PARTNER_TAG")!;
    if (!/^[\w-]{3,40}$/.test(tag)) throw new Error("BAD_CONFIG");
    const body = JSON.stringify({
      Keywords: query,
      PartnerTag: tag,
      PartnerType: "Associates",
      Marketplace: "www.amazon.com",
      ItemCount: 10,
      Resources: ["Images.Primary.Large", "ItemInfo.Title", "ItemInfo.ExternalIds", "Offers.Listings.Price", "Offers.Listings.SavingBasis", "Offers.Listings.Availability.Type"],
    });
    const headers = await signPaapi(body, ctx.env("AMAZON_ACCESS_KEY")!, ctx.env("AMAZON_SECRET_KEY")!);
    const res = await ctx.fetchImpl(`https://${HOST}/paapi5/searchitems`, { method: "POST", headers, body, signal: ctx.signal });
    if (res.status === 401 || res.status === 403) throw new Error("PROVIDER_AUTH");
    if (!res.ok) throw new Error("PROVIDER_ERROR");
    return parseAmazon((await res.json()) as J, tag);
  },
};

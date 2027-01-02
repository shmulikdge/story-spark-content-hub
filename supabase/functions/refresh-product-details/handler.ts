import { callAliExpress, parseProductDetails } from "../fetch-aliexpress-product/aliexpress.ts";
import { cors, rateLimited } from "../_shared/adminAi.ts";
import { dedupeImages } from "../_shared/images.ts";
import { fetchEbay } from "./ebay.ts";

export interface RefreshDeps {
  env: (n: string) => string | undefined;
  isAdmin: (authorization: string) => Promise<boolean>;
  /** לקוח DB בהרשאות המנהל המחובר (RLS). */
  db: (authorization: string) => RefreshDb;
  fetchImpl?: typeof fetch;
}
// deno-lint-ignore no-explicit-any
export type RefreshDb = any;

const UUID = /^[0-9a-f-]{36}$/i;
const httpsOnly = (u: unknown): u is string => typeof u === "string" && /^https:\/\//i.test(u);

/** מרענן תמונות גלריה ופרטים נוספים מ-productdetail.get עבור מוצרי AliExpress. מנהל בלבד. לא נוגע במחיר/קישור/תוכן. */
export function createRefreshHandler(deps: RefreshDeps) {
  return async (req: Request): Promise<Response> => {
    const c = cors(req.headers.get("origin"));
    const reply = (status: number, body: unknown) => new Response(body === null ? null : JSON.stringify(body), { status, headers: { ...c, ...(body === null ? {} : { "Content-Type": "application/json" }), "Cache-Control": "no-store" } });
    try {
      if (req.method === "OPTIONS") return reply(204, null);
      if (req.method !== "POST") return reply(405, { error: "נדרשת בקשת POST" });
      const auth = req.headers.get("authorization");
      let ok = false;
      if (auth && /^Bearer\s+\S+$/i.test(auth)) { try { ok = await deps.isAdmin(auth); } catch { ok = false; } }
      if (!ok) return reply(401, { error: "נדרשת התחברות כמנהל" });
      if (rateLimited(auth!.slice(-24), Date.now(), 30)) return reply(429, { error: "יותר מדי בקשות" });
      let ids: string[];
      try {
        const text = await req.text();
        if (text.length > 4000) return reply(413, { error: "הבקשה ארוכה מדי" });
        const body = JSON.parse(text || "{}") as { productIds?: unknown };
        ids = Array.isArray(body.productIds) ? [...new Set(body.productIds.filter((x): x is string => typeof x === "string" && UUID.test(x)))].slice(0, 20) : [];
      } catch { return reply(400, { error: "גוף הבקשה אינו JSON תקין" }); }
      if (!ids.length) return reply(400, { error: "לא נשלחו מוצרים" });

      const db = deps.db(auth!);
      const { data: rows, error } = await db.from("products").select("id, source, aliexpress_product_id, image_url, color_variants, variants_json").in("id", ids);
      if (error) return reply(500, { error: "קריאת המוצרים נכשלה" });
      type Row = { id: string; source: string | null; aliexpress_product_id: string | null; image_url: string | null; color_variants: unknown; variants_json: unknown };
      const all = (rows ?? []) as Row[];
      const aliRows = all.filter((r) => (r.source ?? "aliexpress") === "aliexpress" && r.aliexpress_product_id && /^\d{5,20}$/.test(r.aliexpress_product_id));
      const ebayRows = all.filter((r) => r.source === "ebay");
      const notes: string[] = [];
      let updated = 0;

      const appKey = deps.env("ALIEXPRESS_APP_KEY"), appSecret = deps.env("ALIEXPRESS_APP_SECRET");
      if (aliRows.length && (!appKey || !appSecret)) notes.push("aliexpress_not_configured");
      else if (aliRows.length) {
        const json = await callAliExpress({ appKey: appKey!, appSecret: appSecret! }, "aliexpress.affiliate.productdetail.get", {
          product_ids: aliRows.map((t) => t.aliexpress_product_id!).join(","), target_currency: "ILS", target_language: "EN", country: "IL",
          tracking_id: deps.env("ALIEXPRESS_TRACKING_ID") || "petboutique",
        }, deps.fetchImpl ?? fetch);
        const found = new Map(parseProductDetails(json).map((p) => [p.aliexpressProductId, p]));
        for (const t of aliRows) {
          const p = found.get(t.aliexpress_product_id!);
          if (!p) continue;
          const patch: Record<string, unknown> = {
            gallery_images: dedupeImages(p.galleryImages.filter(httpsOnly)),
            extra_details: { orders: p.orders, videoUrl: p.videoUrl || null, sourceCategory: p.sourceCategory, refreshedAt: new Date().toISOString() },
          };
          if (!t.image_url && p.imageUrl) patch["image_url"] = p.imageUrl;
          const hasVariants = Array.isArray(t.color_variants) && t.color_variants.length > 0;
          if (!hasVariants && p.colorVariants.length) patch["color_variants"] = p.colorVariants;
          const { error: upErr } = await db.from("products").update(patch).eq("id", t.id);
          if (!upErr) updated++;
        }
      }

      if (ebayRows.length) {
        if (!deps.env("EBAY_APP_ID") || !deps.env("EBAY_CERT_ID")) notes.push("ebay_not_configured");
        else {
          const { data: offerRows } = await db.from("product_offers").select("id, product_id, external_product_id").eq("store", "ebay").in("product_id", ebayRows.map((r) => r.id));
          const offerOf = new Map(((offerRows ?? []) as { id: string; product_id: string; external_product_id: string | null }[]).filter((o) => o.external_product_id).map((o) => [o.product_id, o]));
          const details = await fetchEbay(deps.env, deps.fetchImpl ?? fetch, [...new Set([...offerOf.values()].map((o) => o.external_product_id!))]);
          for (const r of ebayRows) {
            const o = offerOf.get(r.id);
            const d = o ? details.get(o.external_product_id!) : undefined;
            if (!d) continue;
            const patch: Record<string, unknown> = { gallery_images: d.images.filter((u) => u !== r.image_url), last_synced_at: new Date().toISOString() };
            if (!r.image_url && d.images[0]) patch["image_url"] = d.images[0];
            if (d.shipping) Object.assign(patch, { shipping_cost_ils: d.shipping.cost, shipping_estimate_days_min: d.shipping.daysMin, shipping_estimate_days_max: d.shipping.daysMax });
            const current = Array.isArray(r.variants_json) && r.variants_json.length > 0;
            // וריאנטים נשמרים רק כשיש קישור שותפים לווריאנט (החוזה של ProductVariant). קיימים (ידניים) לא נדרסים
            const verified = d.variants.filter((v) => v.affiliateUrl).map((v) => ({ size: v.size, type: v.type, color: v.color, sku: v.sku, affiliateUrl: v.affiliateUrl, price: v.price ?? null, imageUrl: v.imageUrl, stock: v.stock ?? null, inStock: v.inStock }));
            if (!current && verified.length) patch["variants_json"] = verified;
            const { error: upErr } = await db.from("products").update(patch).eq("id", r.id);
            if (!upErr) {
              updated++;
              if (d.shipping && o) await db.from("product_offers").update({ shipping_cost: d.shipping.cost, shipping_days_min: d.shipping.daysMin, shipping_days_max: d.shipping.daysMax, ship_to_country: "IL" }).eq("id", o.id);
            }
          }
        }
      }
      if (!aliRows.length && !ebayRows.length) return reply(200, { updated: 0, skipped: ids.length, notes });
      return reply(200, { updated, skipped: ids.length - updated, notes });
    } catch (e) {
      console.error("refresh failed", e instanceof Error ? e.name : "unknown");
      return reply(502, { error: "הרענון נכשל. נסו שוב" });
    }
  };
}

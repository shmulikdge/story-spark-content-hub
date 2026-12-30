import { callAliExpress, parseProductDetails } from "../fetch-aliexpress-product/aliexpress.ts";
import { cors, rateLimited } from "../_shared/adminAi.ts";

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
      const appKey = deps.env("ALIEXPRESS_APP_KEY"), appSecret = deps.env("ALIEXPRESS_APP_SECRET");
      if (!appKey || !appSecret) return reply(503, { error: "פרטי החיבור ל-AliExpress לא הוגדרו", code: "not_configured" });
      let ids: string[];
      try {
        const text = await req.text();
        if (text.length > 4000) return reply(413, { error: "הבקשה ארוכה מדי" });
        const body = JSON.parse(text || "{}") as { productIds?: unknown };
        ids = Array.isArray(body.productIds) ? [...new Set(body.productIds.filter((x): x is string => typeof x === "string" && UUID.test(x)))].slice(0, 20) : [];
      } catch { return reply(400, { error: "גוף הבקשה אינו JSON תקין" }); }
      if (!ids.length) return reply(400, { error: "לא נשלחו מוצרים" });

      const db = deps.db(auth!);
      const { data: rows, error } = await db.from("products").select("id, aliexpress_product_id, image_url, color_variants").in("id", ids);
      if (error) return reply(500, { error: "קריאת המוצרים נכשלה" });
      const targets = ((rows ?? []) as { id: string; aliexpress_product_id: string | null; image_url: string | null; color_variants: unknown }[]).filter((r) => r.aliexpress_product_id && /^\d{5,20}$/.test(r.aliexpress_product_id));
      if (!targets.length) return reply(200, { updated: 0, skipped: ids.length });
      const json = await callAliExpress({ appKey, appSecret }, "aliexpress.affiliate.productdetail.get", {
        product_ids: targets.map((t) => t.aliexpress_product_id!).join(","), target_currency: "ILS", target_language: "EN", country: "IL",
        tracking_id: deps.env("ALIEXPRESS_TRACKING_ID") || "petboutique",
      }, deps.fetchImpl ?? fetch);
      const found = new Map(parseProductDetails(json).map((p) => [p.aliexpressProductId, p]));
      let updated = 0;
      for (const t of targets) {
        const p = found.get(t.aliexpress_product_id!);
        if (!p) continue;
        const gallery = p.galleryImages.filter(httpsOnly);
        const patch: Record<string, unknown> = {
          gallery_images: gallery,
          extra_details: { orders: p.orders, videoUrl: p.videoUrl || null, sourceCategory: p.sourceCategory, refreshedAt: new Date().toISOString() },
        };
        if (!t.image_url && p.imageUrl) patch["image_url"] = p.imageUrl;
        const hasVariants = Array.isArray(t.color_variants) && t.color_variants.length > 0;
        if (!hasVariants && p.colorVariants.length) patch["color_variants"] = p.colorVariants;
        const { error: upErr } = await db.from("products").update(patch).eq("id", t.id);
        if (!upErr) updated++;
      }
      return reply(200, { updated, skipped: ids.length - updated });
    } catch (e) {
      console.error("refresh failed", e instanceof Error ? e.name : "unknown");
      return reply(502, { error: "הרענון נכשל. נסו שוב" });
    }
  };
}

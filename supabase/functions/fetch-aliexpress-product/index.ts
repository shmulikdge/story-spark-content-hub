// Supabase Edge Function: fetch-aliexpress-product
// קלט: { "input": "<קישור AliExpress או מזהה מוצר>" }
// פלט: פרטי מוצר + קישור שותפים רשמי. נגיש למנהלים בלבד.
//
// סודות (supabase secrets set ...): ALIEXPRESS_APP_KEY, ALIEXPRESS_APP_SECRET, ALIEXPRESS_TRACKING_ID
import { createClient } from "npm:@supabase/supabase-js@2";
import { callAliExpress, parseProductDetail, parsePromotionLink, resolveProductId } from "./aliexpress.ts";

const ALLOWED_ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);

function cors(req: Request) {
  const origin = req.headers.get("origin") ?? "";
  const allow = ALLOWED_ORIGINS.length === 0 || ALLOWED_ORIGINS.includes(origin) ? origin || "*" : ALLOWED_ORIGINS[0]!;
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

Deno.serve(async (req) => {
  const headers = { ...cors(req), "Content-Type": "application/json" };
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return reply(405, { error: "Method not allowed" });

  try {
    // 1. רק מנהל מחובר
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return reply(401, { error: "נדרשת התחברות" });
    const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return reply(401, { error: "נדרשת התחברות" });
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (!isAdmin) return reply(403, { error: "אין הרשאת מנהל" });

    // 2. סודות מהסביבה (לעולם לא בקוד)
    const appKey = Deno.env.get("ALIEXPRESS_APP_KEY");
    const appSecret = Deno.env.get("ALIEXPRESS_APP_SECRET");
    const trackingId = Deno.env.get("ALIEXPRESS_TRACKING_ID");
    if (!appKey || !appSecret || !trackingId) {
      return reply(503, { error: "מפתחות AliExpress עדיין לא הוגדרו בשרת", code: "NOT_CONFIGURED" });
    }
    const creds = { appKey, appSecret };

    // 3. קלט
    const body = await req.json().catch(() => ({}));
    const input = typeof body?.input === "string" ? body.input.slice(0, 2000) : "";
    if (!input.trim()) return reply(400, { error: "חסר קישור או מזהה מוצר" });
    const productId = await resolveProductId(input);

    // 4. פרטי מוצר
    const detailJson = await callAliExpress(creds, "aliexpress.affiliate.productdetail.get", {
      product_ids: productId,
      target_currency: "ILS",
      target_language: "EN",
      country: "IL",
      tracking_id: trackingId,
    });
    const detail = parseProductDetail(detailJson);

    // 5. קישור שותפים רשמי
    const linkJson = await callAliExpress(creds, "aliexpress.affiliate.link.generate", {
      promotion_link_type: "0",
      source_values: `https://www.aliexpress.com/item/${productId}.html`,
      tracking_id: trackingId,
    });
    const affiliateLink = parsePromotionLink(linkJson);
    if (!affiliateLink) return reply(502, { error: "AliExpress לא החזיר קישור שותפים" });

    const { detailUrl: _ignored, ...product } = detail;
    return reply(200, { product: { ...product, affiliateLink } });
  } catch (e) {
    console.error("fetch-aliexpress-product failed:", e instanceof Error ? e.message : e);
    return reply(502, { error: e instanceof Error ? e.message : "שגיאה לא צפויה" });
  }
});

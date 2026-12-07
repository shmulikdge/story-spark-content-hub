import { AliExpressError, callAliExpress, parseInput, parseProductDetail, parseProductQuery, parsePromotionLink, parsePromotionLinks, resolveProductId } from "./aliexpress.ts";

type Dependencies = {
  env: (name: string) => string | undefined;
  isAdmin: (authorization: string) => Promise<boolean>;
  fetchImpl?: typeof fetch;
};

export function createHandler(deps: Dependencies) {
  // Best-effort bounded cache per warm instance; no credentials or private data.
  const cache = new Map<string, { expires: number; body: unknown }>();
  return async (req: Request): Promise<Response> => {
    const origin = req.headers.get("origin") ?? "";
    const allowed = (deps.env("ALLOWED_ORIGINS") ?? "").split(",").map(s => s.trim()).filter(Boolean);
    const headers = {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": allowed.length ? (allowed.includes(origin) ? origin : allowed[0]) : "*",
      "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Cache-Control": "no-store",
      "Vary": "Origin",
    };
    const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (req.method !== "POST") return reply(405, { error: "נדרשת בקשת POST" });
    let input: ReturnType<typeof parseInput>;
    try {
      const text = await req.text();
      if (text.length > 4096) return reply(413, { error: "הבקשה ארוכה מדי" });
      const body: unknown = JSON.parse(text);
      if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("INVALID_INPUT");
      input = parseInput(body as Record<string, unknown>);
    } catch {
      return reply(400, { error: "הזינו קישור או מזהה מוצר תקין, או חיפוש באורך 2–120 תווים", code: "INVALID_INPUT" });
    }
    // Public actions only return product DTOs; importing remains admin-only.
    if (input.action === "import") {
      const authorization = req.headers.get("authorization");
      if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) return reply(401, { error: "נדרשת התחברות" });
      try {
        if (!(await deps.isAdmin(authorization))) return reply(403, { error: "אין הרשאת מנהל" });
      } catch { return reply(401, { error: "נדרשת התחברות" }); }
    }
    const appKey = deps.env("ALIEXPRESS_APP_KEY");
    const appSecret = deps.env("ALIEXPRESS_APP_SECRET");
    const trackingId = deps.env("ALIEXPRESS_TRACKING_ID");
    if (!appKey || !appSecret) return reply(503, { error: "פרטי החיבור ל-AliExpress עדיין לא הוגדרו", code: "NOT_CONFIGURED" });
    // Tracking ID is required for commission attribution. Never fall back to an untracked URL.
    if (!trackingId) return reply(503, { error: "נדרש Tracking ID מפורטל השותפים כדי ליצור קישורי שותפים", code: "TRACKING_REQUIRED" });
    const creds = { appKey, appSecret };
    const fetchImpl = deps.fetchImpl ?? fetch;
    const call = (method: string, params: Record<string, string>) => callAliExpress(creds, method, params, fetchImpl);
    const common = { target_currency: "ILS", target_language: "EN", country: "IL", tracking_id: trackingId };
    const key = JSON.stringify(input);
    const cached = cache.get(key);
    if (input.action !== "import" && cached && cached.expires > Date.now()) return reply(200, cached.body);
    try {
      let body: unknown;
      if (input.action === "query") {
        const found = parseProductQuery(await call("aliexpress.affiliate.product.query", {
          ...common, keywords: input.keywords, page_no: String(input.page), page_size: "20",
        }));
        const links = found.products.length ? parsePromotionLinks(await call("aliexpress.affiliate.link.generate", {
          tracking_id: trackingId, promotion_link_type: "0", source_values: found.products.map(p => p.detailUrl).join(","),
        })) : new Map<string, string>();
        const products = found.products.flatMap(({ detailUrl: _detail, ...p }) => {
          const affiliateLink = links.get(p.aliexpressProductId);
          return affiliateLink ? [{ ...p, affiliateLink }] : [];
        });
        body = { products, total: found.total, page: input.page, hasMore: found.products.length > 0 && input.page < 20 && input.page * 20 < found.total };
        if (found.products.length && !products.length) throw new AliExpressError("PROVIDER_ERROR");
      } else {
        const productId = await resolveProductId(input.input, fetchImpl);
        const { detailUrl: _detail, ...product } = parseProductDetail(await call("aliexpress.affiliate.productdetail.get", { ...common, product_ids: productId }));
        const affiliateLink = parsePromotionLink(await call("aliexpress.affiliate.link.generate", {
          tracking_id: trackingId, promotion_link_type: "0", source_values: `https://www.aliexpress.com/item/${productId}.html`,
        }));
        if (!affiliateLink) throw new AliExpressError("PROVIDER_ERROR");
        body = { product: { ...product, affiliateLink } };
      }
      if (input.action !== "import") {
        if (cache.size >= 100) cache.delete(cache.keys().next().value!);
        cache.set(key, { expires: Date.now() + 300_000, body });
      }
      return reply(200, body);
    } catch (error) {
      const code = error instanceof AliExpressError ? error.code : "PROVIDER_ERROR";
      // Log only static classifications, never provider messages, requests, or credentials.
      console.error("AliExpress request failed", code);
      return reply(code === "NOT_FOUND" ? 404 : 502, {
        code,
        error: code === "NOT_FOUND" ? "המוצר לא נמצא בתוכנית השותפים" : code === "PROVIDER_AUTH" ? "AliExpress דחה את פרטי החיבור. בדקו את ההרשאות והמפתחות בפורטל" : "AliExpress לא השלים את הבקשה. בדקו שהאפליקציה מאושרת ל-Affiliates API ונסו שוב",
      });
    }
  };
}

// מעטפת משותפת לפונקציות AI למנהל בלבד: CORS מצומצם, אימות מנהל, גבול גודל גוף, והגבלת קצב פשוטה לכל מופע.
export interface AdminAiDeps {
  env: (name: string) => string | undefined;
  isAdmin: (authorization: string) => Promise<boolean>;
  fetchImpl?: typeof fetch;
  now?: () => number;
}

const ALLOWED = new Set(["https://www.ourpetpath.com", "https://ourpetpath.com"]);
export const isAllowedOrigin = (o: string | null) => !!o && (ALLOWED.has(o) || /^http:\/\/localhost:\d+$/.test(o));

export function cors(origin: string | null): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin! : "https://www.ourpetpath.com",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

const hits = new Map<string, number[]>();
/** עד `limit` קריאות לדקה לכל מנהל (בזיכרון המופע; מגן מפני לולאות ובזבוז מכסה). */
export function rateLimited(key: string, now: number, limit = 20): boolean {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= limit) { hits.set(key, recent); return true; }
  recent.push(now); hits.set(key, recent);
  return false;
}

export function createAdminAiHandler(deps: AdminAiDeps, run: (body: Record<string, unknown>, apiKey: string, model: string | undefined) => Promise<unknown>) {
  return async (req: Request): Promise<Response> => {
    const c = cors(req.headers.get("origin"));
    const reply = (status: number, body: unknown) =>
      new Response(body === null ? null : JSON.stringify(body), { status, headers: { ...c, ...(body === null ? {} : { "Content-Type": "application/json" }), "Cache-Control": "no-store" } });
    try {
      if (req.method === "OPTIONS") return reply(204, null);
      if (req.method !== "POST") return reply(405, { error: "נדרשת בקשת POST" });
      const auth = req.headers.get("authorization");
      let ok = false;
      if (auth && /^Bearer\s+\S+$/i.test(auth)) { try { ok = await deps.isAdmin(auth); } catch { ok = false; } }
      if (!ok) return reply(401, { error: "נדרשת התחברות כמנהל" });
      if (rateLimited(auth!.slice(-24), (deps.now ?? Date.now)())) return reply(429, { error: "יותר מדי בקשות. נסו שוב בעוד דקה" });
      const apiKey = deps.env("GEMINI_API_KEY");
      if (!apiKey) return reply(503, { error: "GEMINI_API_KEY לא מוגדר בפונקציה. הוסיפו אותו ב-Supabase Secrets ופרסו מחדש", code: "not_configured" });
      let body: Record<string, unknown>;
      try {
        const text = await req.text();
        if (text.length > 20_000) return reply(413, { error: "הבקשה ארוכה מדי" });
        const parsed: unknown = JSON.parse(text || "{}");
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return reply(400, { error: "גוף הבקשה אינו אובייקט" });
        body = parsed as Record<string, unknown>;
      } catch { return reply(400, { error: "גוף הבקשה אינו JSON תקין" }); }
      try {
        return reply(200, await run(body, apiKey, deps.env("GEMINI_MODEL")));
      } catch (e) {
        const m = e instanceof Error ? e.message : "";
        if (m === "BAD_INPUT") return reply(400, { error: "קלט לא תקין" });
        if (m === "AI_RATE_LIMITED") return reply(429, { error: "מכסת Gemini (Free tier) הוגבלה זמנית (429). נסו שוב בעוד דקה, או הקטינו את קצב ההעשרה", code: "ai_quota" });
        const h = /^AI_HTTP_(\d{3})(?::([A-Z_]+))?:([a-z0-9.-]+)$/.exec(m);
        if (h) {
          const [, code, status, model] = h;
          const reason = code === "404" ? `המודל "${model}" לא נמצא, ולא נמצא מודל Flash זמין במפתח הזה. הפעילו את Generative Language API או הגדירו GEMINI_MODEL תקין`
            : code === "400" ? "המפתח או הבקשה נדחו על ידי Gemini (400). בדקו ש-GEMINI_API_KEY תקין"
            : code === "401" || code === "403" ? "Gemini דחה את המפתח (403). בדקו הגבלות על המפתח ושה-Generative Language API מופעל בפרויקט"
            : `שגיאת Gemini ${code}`;
          console.error("ai failed", m);
          return reply(502, { error: reason, code: "ai_provider", http: Number(code), providerStatus: status ?? null, model });
        }
        if (m === "INVALID_AI_RESPONSE") return reply(502, { error: "Gemini החזיר תשובה לא תקינה. נסו שוב", code: "ai_invalid" });
        console.error("ai failed", m);
        return reply(502, { error: "יצירת התוכן נכשלה. נסו שוב" });
      }
    } catch {
      return reply(500, { error: "שגיאת שרת" });
    }
  };
}

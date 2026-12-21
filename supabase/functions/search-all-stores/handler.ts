import { MAX_RESULTS, type NormalizedProduct, type StoreSearchAdapter } from "../_shared/adapters/types.ts";

export type StoreStatus = "ok" | "not_configured" | "error" | "timeout";

export interface SearchDeps {
  env: (name: string) => string | undefined;
  isAdmin: (authorization: string) => Promise<boolean>;
  adapters: Record<string, StoreSearchAdapter>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const ALLOWED_ORIGINS = new Set(["https://www.ourpetpath.com", "https://ourpetpath.com"]);
const isAllowedOrigin = (o: string | null) => !!o && (ALLOWED_ORIGINS.has(o) || /^http:\/\/localhost:\d+$/.test(o));

export function corsHeaders(origin: string | null): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin! : "https://www.ourpetpath.com",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

export function createSearchHandler(deps: SearchDeps) {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const timeoutMs = deps.timeoutMs ?? 12_000;
  return async (req: Request): Promise<Response> => {
    const cors = corsHeaders(req.headers.get("origin"));
    const reply = (status: number, body: unknown) =>
      new Response(body === null ? null : JSON.stringify(body), { status, headers: { ...cors, ...(body === null ? {} : { "Content-Type": "application/json" }), "Cache-Control": "no-store" } });
    try {
      if (req.method === "OPTIONS") return reply(204, null);
      if (req.method !== "POST") return reply(405, { error: "נדרשת בקשת POST" });
      const auth = req.headers.get("authorization");
      let ok = false;
      if (auth && /^Bearer\s+\S+$/i.test(auth)) { try { ok = await deps.isAdmin(auth); } catch { ok = false; } }
      if (!ok) return reply(401, { error: "נדרשת התחברות כמנהל" });

      let body: Record<string, unknown>;
      try {
        const text = await req.text();
        if (text.length > 10_000) return reply(413, { error: "הבקשה ארוכה מדי" });
        body = JSON.parse(text || "{}");
      } catch { return reply(400, { error: "גוף הבקשה אינו JSON תקין" }); }
      const query = typeof body["query"] === "string" ? body["query"].trim().replace(/\s+/g, " ") : "";
      if (query.length < 2 || query.length > 100) return reply(400, { error: "מילת חיפוש: 2 עד 100 תווים" });
      const requested = Array.isArray(body["stores"]) ? (body["stores"] as unknown[]).filter((s): s is string => typeof s === "string") : Object.keys(deps.adapters);
      const unique = [...new Set(requested)];
      const names = unique.filter((s) => deps.adapters[s]);

      const statuses: Record<string, { status: StoreStatus; count: number }> = {};
      for (const s of unique) if (!deps.adapters[s]) statuses[s] = { status: "error", count: 0 };

      const results = await Promise.all(names.map(async (name): Promise<NormalizedProduct[]> => {
        const adapter = deps.adapters[name]!;
        if (adapter.requiredSecrets.some((k) => !deps.env(k))) { statuses[name] = { status: "not_configured", count: 0 }; return []; }
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeoutMs);
        try {
          const items = (await adapter.search(query, { env: deps.env, fetchImpl, signal: ctrl.signal })).slice(0, MAX_RESULTS);
          statuses[name] = { status: "ok", count: items.length };
          return items;
        } catch (e) {
          // לא מחזירים הודעות ספק: הן עלולות להכיל פרמטרים חתומים
          statuses[name] = { status: ctrl.signal.aborted ? "timeout" : "error", count: 0 };
          console.error("search failed", name, e instanceof Error ? e.message : "unknown");
          return [];
        } finally { clearTimeout(timer); }
      }));
      return reply(200, { query, statuses, results: results.flat() });
    } catch {
      return reply(500, { error: "החיפוש נכשל" });
    }
  };
}

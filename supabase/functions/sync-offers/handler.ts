import type { AdapterContext, StoreAdapter } from "./adapters/types.ts";
import { runScanBatch, type ScanDb } from "./scan.ts";
import { classifyStatus, groupByStore, isSafeHttpsUrl, patchFor, toRefs, type LinkVerdict, type OfferRow } from "./logic.ts";

/** גישה למסד בהרשאות שירות. מופשט כדי שאפשר יהיה לבדוק בלי רשת. */
export interface SyncDb {
  /** חנויות עם api_enabled. */
  apiStores(): Promise<string[]>;
  offers(filter: { productIds?: string[]; store?: string; limit: number }): Promise<OfferRow[]>;
  patchOffer(id: string, patch: Record<string, unknown>): Promise<void>;
  /** מעדכן גם את מחיר המוצר הקנוני כשההצעה היא של חנות המקור שלו, כדי שכרטיס הקטלוג יהיה עדכני. */
  syncProductPrice(productId: string, store: string, price: number | null, originalPrice: number | null): Promise<void>;
  /** סריקת קטלוג (mode "scan"). אופציונלי כדי שמצבים אחרים ובדיקות קיימות לא יושפעו. */
  scan?: ScanDb;
}

export interface SyncDeps {
  env: (name: string) => string | undefined;
  /** true אם הקריאה ממנהל מחובר. */
  isAdmin: (authorization: string) => Promise<boolean>;
  db: () => SyncDb;
  adapters: Record<string, StoreAdapter>;
  fetchImpl?: typeof fetch;
  now?: () => Date;
}

const MAX_OFFERS = 500;
const LINK_BATCH = 40;

async function sameSecret(a: string, b: string) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([a, b].map(async (t) => new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(t)))));
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

export function createSyncHandler(deps: SyncDeps) {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const now = deps.now ?? (() => new Date());
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
  };
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers });

  return async (req: Request): Promise<Response> => {
    try {
      if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
      if (req.method !== "POST") return reply(405, { error: "נדרשת בקשת POST" });

      // הרשאה: מנהל מחובר, או קרון עם סוד משותף (SYNC_CRON_SECRET)
      const cronSecret = deps.env("SYNC_CRON_SECRET");
      const sent = req.headers.get("x-cron-secret");
      let allowed = !!(cronSecret && sent && (await sameSecret(cronSecret, sent)));
      if (!allowed) {
        const auth = req.headers.get("authorization");
        if (auth && /^Bearer\s+\S+$/i.test(auth)) {
          try { allowed = await deps.isAdmin(auth); } catch { allowed = false; }
        }
      }
      if (!allowed) return reply(401, { error: "נדרשת התחברות כמנהל" });

      let body: Record<string, unknown> = {};
      try {
        const text = await req.text();
        if (text.length > 100_000) return reply(413, { error: "הבקשה ארוכה מדי" });
        body = text ? JSON.parse(text) : {};
      } catch { return reply(400, { error: "גוף הבקשה אינו JSON תקין" }); }
      const productIds = Array.isArray(body["productIds"]) ? (body["productIds"] as unknown[]).filter((x): x is string => typeof x === "string" && /^[0-9a-f-]{36}$/i.test(x)).slice(0, 1000) : undefined;
      const store = typeof body["store"] === "string" && /^[a-z0-9-]{1,40}$/.test(body["store"]) ? body["store"] : undefined;
      const mode = body["mode"] === "links" ? "links" : body["mode"] === "scan" ? "scan" : "sync";
      const db = deps.db();
      if (mode === "scan") {
        if (!db.scan) return reply(501, { error: "הסריקה אינה זמינה" });
        const runId = typeof body["runId"] === "string" && /^[0-9a-f-]{36}$/i.test(body["runId"]) ? body["runId"] : undefined;
        const startedAt = typeof body["startedAt"] === "string" && !Number.isNaN(Date.parse(body["startedAt"])) ? body["startedAt"] : undefined;
        const limit = typeof body["limit"] === "number" ? Math.min(40, Math.max(1, Math.floor(body["limit"]))) : 30;
        return reply(200, await runScanBatch({ db: db.scan, adapters: deps.adapters, env: deps.env, fetchImpl, now, apiStores: new Set(await db.apiStores()) }, { runId, startedAt, limit }));
      }
      const rows = await db.offers({ productIds, store, limit: MAX_OFFERS });
      const stamp = now().toISOString();

      if (mode === "links") {
        const checked = { ok: 0, broken: 0, unknown: 0 };
        for (const r of rows.slice(0, LINK_BATCH)) {
          let verdict: LinkVerdict = "unknown";
          if (isSafeHttpsUrl(r.affiliate_url)) {
            try {
              const res = await fetchImpl(r.affiliate_url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Mozilla/5.0 (compatible; OurPetPathLinkCheck/1.0)" } });
              verdict = classifyStatus(res.status);
              await res.body?.cancel();
            } catch { verdict = "unknown"; }
          } else verdict = "broken";
          checked[verdict]++;
          await db.patchOffer(r.id, { link_status: verdict, link_checked_at: stamp });
        }
        return reply(200, { mode, ...checked, remaining: Math.max(0, rows.length - LINK_BATCH) });
      }

      const apiStores = new Set((await db.apiStores()).filter((s) => deps.adapters[s]));
      const groups = groupByStore(rows, apiStores);
      const ctx: AdapterContext = { env: deps.env, fetchImpl };
      let updated = 0, failed = 0, skipped = rows.length - [...groups.values()].reduce((n, g) => n + g.length, 0);
      const stores: Record<string, { updated: number; failed: number; reason?: string }> = {};

      for (const [name, group] of groups) {
        const adapter = deps.adapters[name]!;
        const s = (stores[name] = { updated: 0, failed: 0 } as { updated: number; failed: number; reason?: string });
        if (adapter.requiredSecrets.some((k) => !deps.env(k))) { s.reason = "MISSING_SECRETS"; skipped += group.length; continue; }
        for (let i = 0; i < group.length; i += adapter.batchSize) {
          const part = group.slice(i, i + adapter.batchSize);
          try {
            const live = await adapter.fetchLive(toRefs(part), ctx);
            for (const r of part) {
              const res = live.get(r.external_product_id!);
              if (!res) { s.failed++; failed++; continue; }
              await db.patchOffer(r.id, patchFor(res, stamp));
              if (res !== "missing" && (!res.currency || res.currency === "ILS")) await db.syncProductPrice(r.product_id, name, res.price, res.originalPrice);
              s.updated++; updated++;
            }
          } catch {
            for (const r of part) { await db.patchOffer(r.id, { sync_error: "PROVIDER_ERROR" }); s.failed++; failed++; }
          }
        }
      }
      return reply(200, { mode, updated, failed, skipped, stores });
    } catch (e) {
      console.error("sync-offers failed", e instanceof Error ? e.name : "unknown");
      return reply(500, { error: "הסנכרון נכשל" });
    }
  };
}

// סריקת קטלוג: מחיר, זמינות ותקינות קישור, והסתרה/החזרה אוטומטית של מוצרים. סריקה בקבוצות; הלקוח קורא שוב עד done.
import type { AdapterContext, LiveOffer, StoreAdapter } from "./adapters/types.ts";
import { classifyStatus, isSafeHttpsUrl, patchFor, toRefs, type LinkVerdict, type OfferRow } from "./logic.ts";

export interface ScanOfferRow extends OfferRow { currency: string | null; link_status: string }
export interface ScanProductRow { id: string; title: string; source: string; is_active: boolean; extra_details: Record<string, unknown> | null }
export interface OfferState { product_id: string; in_stock: boolean; link_status: string }

export interface ScanDb {
  createRun(): Promise<{ id: string; startedAt: string }>;
  pending(runStart: string, limit: number): Promise<{ rows: ScanOfferRow[]; remaining: number }>;
  patchOffer(id: string, patch: Record<string, unknown>): Promise<void>;
  offerStates(productIds: string[]): Promise<OfferState[]>;
  products(ids: string[]): Promise<ScanProductRow[]>;
  updateProduct(id: string, patch: Record<string, unknown>): Promise<void>;
  bumpRun(id: string, counts: ScanCounts, flagged: Flagged[], finished: boolean): Promise<void>;
}

export interface ScanCounts { scanned: number; priceUpdated: number; outOfStock: number; deadLinks: number; unpublished: number; republished: number; errors: number; skipped: number }
export type FlagReason = "out_of_stock" | "dead_link";
export interface Flagged { productId: string; title: string; reason: FlagReason; action: "unpublished" | "republished" | "flagged" }

export interface ScanDeps {
  db: ScanDb;
  adapters: Record<string, StoreAdapter>;
  apiStores: Set<string>;
  env: (n: string) => string | undefined;
  fetchImpl: typeof fetch;
  now: () => Date;
}

const emptyCounts = (): ScanCounts => ({ scanned: 0, priceUpdated: 0, outOfStock: 0, deadLinks: 0, unpublished: 0, republished: 0, errors: 0, skipped: 0 });

/** החלטת מצב מוצר מההצעות שלו. חי = יש לפחות הצעה אחת במלאי עם קישור שלא שבור. */
export function decideProductState(offers: Pick<OfferState, "in_stock" | "link_status">[], product: Pick<ScanProductRow, "is_active" | "extra_details">):
  { action: "unpublish"; reason: FlagReason } | { action: "republish" } | { action: "none" } {
  if (!offers.length) return { action: "none" };
  const live = offers.some((o) => o.in_stock && o.link_status !== "broken");
  const autoHidden = product.extra_details?.["scan_unpublished"] === true;
  if (!live && product.is_active) return { action: "unpublish", reason: offers.every((o) => o.link_status === "broken") ? "dead_link" : "out_of_stock" };
  if (live && !product.is_active && autoHidden) return { action: "republish" };
  return { action: "none" };
}

const priceChanged = (a: number | null, b: number | null) => a !== null && b !== null && Math.abs(a - b) > 0.004;

async function checkLink(url: string, fetchImpl: typeof fetch): Promise<LinkVerdict> {
  if (!isSafeHttpsUrl(url)) return "broken";
  try {
    const res = await fetchImpl(url, { method: "GET", redirect: "follow", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Mozilla/5.0 (compatible; OurPetPathLinkCheck/1.0)" } });
    const v = classifyStatus(res.status);
    await res.body?.cancel();
    return v;
  } catch { return "unknown"; }
}

export async function runScanBatch(deps: ScanDeps, input: { runId?: string; startedAt?: string; limit: number }) {
  const { db } = deps;
  const run = input.runId && input.startedAt ? { id: input.runId, startedAt: input.startedAt } : await db.createRun();
  const stamp = deps.now().toISOString();
  const { rows, remaining } = await db.pending(run.startedAt, input.limit);
  const counts = emptyCounts();
  const flagged: Flagged[] = [];
  const touched = new Set<string>();
  /** תמונת מחיר/משלוח להעתקה למוצר, רק מההצעה של חנות המקור שלו. */
  const snapshots = new Map<string, { store: string; live: LiveOffer }>();

  const byStore = new Map<string, ScanOfferRow[]>();
  for (const r of rows) byStore.set(r.store, [...(byStore.get(r.store) ?? []), r]);
  const ctx: AdapterContext = { env: deps.env, fetchImpl: deps.fetchImpl };

  for (const [store, group] of byStore) {
    const adapter = deps.adapters[store];
    const canApi = !!adapter && deps.apiStores.has(store) && !adapter.requiredSecrets.some((k) => !deps.env(k));
    for (const r of group) touched.add(r.product_id);
    if (canApi) {
      const withId = group.filter((r) => r.external_product_id);
      const noId = group.filter((r) => !r.external_product_id);
      for (let i = 0; i < withId.length; i += adapter.batchSize) {
        const part = withId.slice(i, i + adapter.batchSize);
        try {
          const live = await adapter.fetchLive(toRefs(part), ctx);
          for (const r of part) {
            counts.scanned++;
            const res = live.get(r.external_product_id!);
            if (!res) { counts.errors++; await db.patchOffer(r.id, { last_synced_at: stamp, sync_error: "NO_RESULT" }); continue; }
            await db.patchOffer(r.id, patchFor(res, stamp));
            if (res === "missing") { counts.deadLinks++; continue; }
            if (!res.inStock) counts.outOfStock++;
            const sameCurrency = !res.currency || !r.currency || res.currency === r.currency;
            if (sameCurrency && priceChanged(r.price, res.price)) counts.priceUpdated++;
            snapshots.set(`${r.product_id}|${store}`, { store, live: res });
          }
        } catch {
          for (const r of part) { counts.scanned++; counts.errors++; await db.patchOffer(r.id, { last_synced_at: stamp, sync_error: "PROVIDER_ERROR" }); }
        }
      }
      for (const r of noId) await linkOnly(r);
    } else {
      for (const r of group) await linkOnly(r);
    }
  }

  async function linkOnly(r: ScanOfferRow) {
    counts.scanned++;
    counts.skipped++;
    const verdict = await checkLink(r.affiliate_url, deps.fetchImpl);
    if (verdict === "broken") counts.deadLinks++;
    // "unknown" (חסימת בוטים/שגיאת שרת) לא משנה סטטוס קיים. לעולם לא מסמנים שבור בלי הוכחה
    await db.patchOffer(r.id, { last_synced_at: stamp, link_checked_at: stamp, ...(verdict === "unknown" ? {} : { link_status: verdict }) });
  }

  // החלטות ברמת המוצר, לפי מצב ההצעות העדכני במסד
  const ids = [...touched];
  if (ids.length) {
    const [states, products] = await Promise.all([db.offerStates(ids), db.products(ids)]);
    for (const p of products) {
      const mine = states.filter((s) => s.product_id === p.id);
      const decision = decideProductState(mine, p);
      const snap = snapshots.get(`${p.id}|${p.source}`);
      const patch: Record<string, unknown> = { last_synced_at: stamp };
      if (snap && snap.live.price !== null && (!snap.live.currency || snap.live.currency === "ILS")) {
        patch["price"] = snap.live.price;
        patch["original_price"] = snap.live.originalPrice;
      }
      if (snap?.live.shipping) {
        patch["shipping_cost_ils"] = snap.live.shipping.cost;
        patch["shipping_estimate_days_min"] = snap.live.shipping.daysMin;
        patch["shipping_estimate_days_max"] = snap.live.shipping.daysMax;
      }
      const extra = { ...(p.extra_details ?? {}) };
      if (decision.action === "unpublish") {
        patch["is_active"] = false;
        patch["extra_details"] = { ...extra, scan_unpublished: true, scan_reason: decision.reason, scan_at: stamp };
        counts.unpublished++;
        flagged.push({ productId: p.id, title: p.title, reason: decision.reason, action: "unpublished" });
      } else if (decision.action === "republish") {
        delete extra["scan_unpublished"]; delete extra["scan_reason"]; delete extra["scan_at"];
        patch["is_active"] = true;
        patch["extra_details"] = extra;
        counts.republished++;
        flagged.push({ productId: p.id, title: p.title, reason: "out_of_stock", action: "republished" });
      }
      await db.updateProduct(p.id, patch);
    }
  }

  const left = Math.max(0, remaining - rows.length);
  const done = left === 0 || rows.length === 0;
  await db.bumpRun(run.id, counts, flagged, done);
  return { mode: "scan" as const, runId: run.id, startedAt: run.startedAt, ...counts, remaining: left, done, flagged };
}

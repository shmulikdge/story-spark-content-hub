import { supabase } from "@/integrations/supabase/client";
import { functionErrorMessage } from "@/lib/enrichClient";
import { pairKey } from "@/lib/dedupe";

export interface ScanFlag { productId: string; title: string; reason: "out_of_stock" | "dead_link"; action: "unpublished" | "republished" | "flagged" }
export interface ScanSummary { scanned: number; priceUpdated: number; outOfStock: number; deadLinks: number; unpublished: number; republished: number; errors: number; skipped: number; flagged: ScanFlag[] }
interface BatchResult extends ScanSummary { runId: string; startedAt: string; remaining: number; done: boolean }

export const emptySummary = (): ScanSummary => ({ scanned: 0, priceUpdated: 0, outOfStock: 0, deadLinks: 0, unpublished: 0, republished: 0, errors: 0, skipped: 0, flagged: [] });

/** סורק בקבוצות (הפונקציה מטפלת ב-30 הצעות לקריאה) עד שהתור ריק. onProgress מקבל סיכום מצטבר ומספר שנותר. */
export async function runCatalogScan(onProgress: (s: ScanSummary, remaining: number) => void, signal?: AbortSignal): Promise<ScanSummary> {
  const total = emptySummary();
  let runId: string | undefined, startedAt: string | undefined;
  for (let i = 0; i < 100; i++) {
    if (signal?.aborted) break;
    const { data, error } = await supabase.functions.invoke<BatchResult & { error?: string }>("sync-offers", { body: { mode: "scan", runId, startedAt, limit: 30 } });
    if (error || !data || data.error) throw new Error(await functionErrorMessage(error, data, "הסריקה נכשלה"));
    runId = data.runId; startedAt = data.startedAt;
    for (const k of ["scanned", "priceUpdated", "outOfStock", "deadLinks", "unpublished", "republished", "errors", "skipped"] as const) total[k] += data[k];
    total.flagged.push(...data.flagged);
    onProgress({ ...total }, data.remaining);
    if (data.done) break;
  }
  return total;
}

export interface ScanRun { id: string; started_at: string; finished_at: string | null; scanned: number; price_updated: number; out_of_stock: number; dead_links: number; unpublished: number; republished: number; errors: number; skipped: number }

export async function fetchScanRuns(): Promise<ScanRun[]> {
  const sb = supabase as unknown as { from: (t: string) => { select: (c: string) => { order: (c: string, o: { ascending: boolean }) => { limit: (n: number) => Promise<{ data: ScanRun[] | null; error: { message: string } | null }> } } } };
  const { data, error } = await sb.from("catalog_scan_runs").select("*").order("started_at", { ascending: false }).limit(5);
  if (error) throw new Error(error.message);
  return data ?? [];
}

type Sb = { from: (t: string) => Record<string, (...a: unknown[]) => unknown>; rpc: (f: string, a?: unknown) => Promise<{ data: unknown; error: { message: string } | null }> };
const sb = () => supabase as unknown as Sb;

export async function fetchIgnoredPairs(): Promise<Set<string>> {
  const { data, error } = (await (sb().from("similarity_ignored_pairs").select as (c: string) => Promise<{ data: { product_a: string; product_b: string }[] | null; error: { message: string } | null }>)("product_a,product_b"));
  if (error) throw new Error(error.message);
  return new Set((data ?? []).map((r) => pairKey(r.product_a, r.product_b)));
}

/** "לא כפול": כל הזוגות בתוך האשכול נשמרים כמתעלמים. */
export async function ignoreCluster(ids: string[]): Promise<void> {
  const rows = ids.flatMap((a, i) => ids.slice(i + 1).map((b) => ({ product_a: a < b ? a : b, product_b: a < b ? b : a })));
  if (!rows.length) return;
  const { error } = (await (sb().from("similarity_ignored_pairs").upsert as (r: unknown, o: unknown) => Promise<{ error: { message: string } | null }>)(rows, { onConflict: "product_a,product_b", ignoreDuplicates: true }));
  if (error) throw new Error(error.message);
}

export async function fetchClickCounts(): Promise<Map<string, number>> {
  const { data, error } = await sb().rpc("product_click_counts");
  if (error) return new Map(); // הספירה משלימה בלבד: בלי הרשאה/טבלה ממשיכים בלעדיה
  return new Map(((data ?? []) as { product_id: string; clicks: number }[]).map((r) => [r.product_id, Number(r.clicks)]));
}

/** מיזוג מוצר לתוך מוצר אחר (מעביר הצעות/קישורי מאמרים, ומסתיר את המקור). RPC קיים ומוגבל למנהל. */
export async function mergeProduct(sourceId: string, targetId: string): Promise<void> {
  const { error } = await sb().rpc("merge_product_into", { p_source: sourceId, p_target: targetId });
  if (error) throw new Error(error.message);
}

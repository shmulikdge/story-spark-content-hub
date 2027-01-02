import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CopyCheck, Loader2, RefreshCw, Search, Layers } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/ui";
import { fetchCatalogRows, type CatalogRow } from "@/lib/dedupeApi";
import { exactDuplicateGroups, pickKeeper, similarClusters, type DuplicateReason } from "@/lib/dedupe";
import { emptySummary, fetchClickCounts, fetchIgnoredPairs, fetchScanRuns, ignoreCluster, mergeProduct, runCatalogScan, type ScanSummary } from "@/lib/catalogScan";
import { bulkDelete, bulkSetActive } from "@/lib/catalogBulk";
import { getCategory, getSubcategory } from "@/data/taxonomy";
import { formatPrice } from "@/lib/format";
import { sourceLabel } from "@/lib/sources";

const msg = (e: unknown) => (e instanceof Error ? e.message : "הפעולה נכשלה");
const REASON: Record<DuplicateReason, string> = { external_id: "אותו מזהה חנות", url: "אותו קישור", title: "אותה כותרת" };

function Stat({ value, label, warn }: { value: number; label: string; warn?: boolean }) {
  return (
    <div className={`rounded-xl border px-4 py-3 text-center min-w-28 ${warn && value > 0 ? "bg-warning-100 border-warning-300" : "bg-cream-50 border-cream-200"}`}>
      <div className="text-2xl font-bold text-forest-800">{value}</div>
      <div className="text-xs text-forest-500">{label}</div>
    </div>
  );
}

/** סורק מחיר וזמינות: מעדכן מחיר, ומסתיר אוטומטית מוצרים שאזלו או שהקישור שלהם מת (ומחזיר אם חזרו). */
function Scanner() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [summary, setSummary] = useState<ScanSummary | null>(null);
  const runs = useQuery({ queryKey: ["scan-runs"], queryFn: fetchScanRuns, staleTime: 30_000 });
  const start = async () => {
    setBusy(true); setSummary(emptySummary()); setRemaining(null);
    try {
      const done = await runCatalogScan((s, r) => { setSummary(s); setRemaining(r); });
      setSummary(done);
      toast.success(`הסריקה הסתיימה: ${done.scanned} הצעות נסרקו`);
    } catch (e) { toast.error(msg(e)); }
    finally {
      setBusy(false); setRemaining(null);
      void qc.invalidateQueries({ queryKey: ["products"] }); void qc.invalidateQueries({ queryKey: ["offers"] }); void qc.invalidateQueries({ queryKey: ["scan-runs"] });
    }
  };
  return (
    <section className="space-y-3" aria-label="סריקת מחירים וזמינות">
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary text-sm inline-flex items-center gap-2 disabled:opacity-60" disabled={busy} onClick={start}>
          {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <RefreshCw size={16} aria-hidden />} סרוק ועדכן מחירים/זמינות
        </button>
        {busy && <span role="status" className="text-sm text-forest-500">{remaining === null ? "מתחיל..." : `נותרו ${remaining} הצעות לסריקה`}</span>}
      </div>
      <p className="text-xs text-forest-500">הסריקה בודקת את המחיר והמלאי דרך ה-API של החנות (AliExpress, eBay), ובחנויות בלי API רק תקינות קישור (404/410 בלבד). מוצר שאין לו אף הצעה זמינה מוסתר אוטומטית, ומוחזר אם חזר למלאי. אין מחיקה.</p>
      {summary && (
        <div className="space-y-3" role="status">
          <div className="flex flex-wrap gap-2">
            <Stat value={summary.scanned} label="הצעות נסרקו" />
            <Stat value={summary.priceUpdated} label="מחירים עודכנו" />
            <Stat value={summary.outOfStock} label="אזלו מהמלאי" warn />
            <Stat value={summary.deadLinks} label="קישורים מתים" warn />
            <Stat value={summary.unpublished} label="מוצרים הוסתרו" warn />
            <Stat value={summary.republished} label="הוחזרו לפעילות" />
            <Stat value={summary.errors} label="שגיאות" warn />
            <Stat value={summary.skipped} label="נבדקו רק בקישור" />
          </div>
          {summary.flagged.length > 0 && (
            <ul className="text-sm text-forest-700 list-disc ps-5 space-y-0.5">
              {summary.flagged.slice(0, 50).map((f) => (
                <li key={`${f.productId}-${f.action}`}>{f.title} <span className="text-forest-400">({f.action === "republished" ? "הוחזר לפעילות" : f.reason === "dead_link" ? "קישור מת, הוסתר" : "אזל מהמלאי, הוסתר"})</span></li>
              ))}
            </ul>
          )}
        </div>
      )}
      {runs.data && runs.data.length > 0 && (
        <details className="text-xs text-forest-500">
          <summary className="cursor-pointer">סריקות אחרונות</summary>
          <ul className="mt-2 space-y-1">{runs.data.map((r) => (
            <li key={r.id}>{new Date(r.started_at).toLocaleString("he-IL")}: {r.scanned} נסרקו, {r.price_updated} מחירים, {r.out_of_stock} אזלו, {r.dead_links} מתים, {r.unpublished} הוסתרו, {r.errors} שגיאות{r.finished_at ? "" : " (לא הסתיימה)"}</li>
          ))}</ul>
        </details>
      )}
    </section>
  );
}

function Thumb({ r }: { r: CatalogRow }) {
  return r.imageUrl ? <img src={r.imageUrl} alt="" loading="lazy" className="w-20 h-20 rounded-lg object-cover bg-white" /> : <div className="w-20 h-20 rounded-lg bg-cream-200" aria-hidden />;
}

/** כפילויות מדויקות: מזהה חנות, קישור קנוני או כותרת מנורמלת. מיזוג בטוח דרך merge_product_into (הצעות עוברות, המקור מוסתר). */
function ExactDuplicates() {
  const qc = useQueryClient();
  const rows = useQuery({ queryKey: ["catalog-rows"], queryFn: fetchCatalogRows, enabled: false });
  const [busyId, setBusyId] = useState<string | null>(null);
  const groups = useMemo(() => (rows.data ? exactDuplicateGroups(rows.data) : null), [rows.data]);
  const [keep, setKeep] = useState<Record<string, string>>({});
  const merge = async (key: string, ids: string[], keeper: string) => {
    setBusyId(key);
    try {
      for (const id of ids.filter((x) => x !== keeper)) await mergeProduct(id, keeper);
      toast.success("המוצרים מוזגו");
      await rows.refetch(); void qc.invalidateQueries({ queryKey: ["products"] }); void qc.invalidateQueries({ queryKey: ["offers"] });
    } catch (e) { toast.error(msg(e)); } finally { setBusyId(null); }
  };
  return (
    <section className="space-y-3" aria-label="כפילויות מדויקות">
      <button className="btn-outline text-sm inline-flex items-center gap-2 disabled:opacity-60" disabled={rows.isFetching} onClick={() => void rows.refetch()}>
        {rows.isFetching ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <CopyCheck size={16} aria-hidden />} מצא כפילויות מדויקות
      </button>
      <p className="text-xs text-forest-500">כפילות מדויקת = אותו מזהה חנות, אותו קישור (אחרי הסרת פרמטרי מעקב) או אותה כותרת מנורמלת. ייבוא ושמירה חדשים כבר חסומים על אותם כללים.</p>
      {rows.isError && <p role="alert" className="text-sm text-error-600">{msg(rows.error)}</p>}
      {groups && groups.length === 0 && <p role="status" className="text-sm text-forest-600">לא נמצאו כפילויות מדויקות ({rows.data?.length} מוצרים נבדקו).</p>}
      {groups?.map((g) => {
        const key = g.ids.slice().sort().join("|");
        const auto = pickKeeper(g.rows.map((r) => ({ ...r, score: r.offerCount + r.galleryCount })));
        const keeper = keep[key] ?? auto.id;
        return (
          <div key={key} className="rounded-2xl border border-cream-200 bg-white p-4 space-y-3">
            <p className="text-xs text-forest-500">{g.reasons.map((r) => REASON[r]).join(" · ")}</p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {g.rows.map((r) => (
                <li key={r.id} className={`flex gap-3 rounded-xl border p-2 ${keeper === r.id ? "border-forest-600 bg-forest-50" : "border-cream-200"}`}>
                  <Thumb r={r} />
                  <div className="min-w-0 text-sm">
                    <label className="flex items-center gap-2 font-semibold text-forest-800"><input type="radio" name={key} checked={keeper === r.id} onChange={() => setKeep((k) => ({ ...k, [key]: r.id }))} /> שמור</label>
                    <p className="line-clamp-2">{r.title}</p>
                    <p className="text-xs text-forest-500">{sourceLabel(r.source, null)} · {r.price === null ? "—" : formatPrice(r.price)} · {r.offerCount} הצעות{r.isActive ? "" : " · מוסתר"}</p>
                  </div>
                </li>
              ))}
            </ul>
            <button className="btn-primary text-sm disabled:opacity-60" disabled={busyId === key} onClick={() => void merge(key, g.ids, keeper)}>מזג את השאר לתוך המוצר שנבחר</button>
          </div>
        );
      })}
    </section>
  );
}

/** תור דמיון לבדיקה ידנית. אין מחיקה אוטומטית: כל פעולה ביוזמת האדמין. */
function SimilarQueue() {
  const qc = useQueryClient();
  const data = useQuery({
    queryKey: ["similar-queue"], enabled: false,
    queryFn: async () => { const [rows, ignored, clicks] = await Promise.all([fetchCatalogRows(), fetchIgnoredPairs(), fetchClickCounts()]); return { rows, ignored, clicks }; },
  });
  const clusters = useMemo(() => (data.data ? similarClusters(data.data.rows.filter((r) => r.isActive), data.data.ignored) : null), [data.data]);
  const [confirm, setConfirm] = useState<{ keep: string; others: CatalogRow[]; mode: "hide" | "delete" } | null>(null);
  const [busy, setBusy] = useState(false);
  const act = async (fn: () => Promise<unknown>, ok: string) => {
    setBusy(true);
    try { await fn(); toast.success(ok); await data.refetch(); void qc.invalidateQueries({ queryKey: ["products"] }); }
    catch (e) { toast.error(msg(e)); } finally { setBusy(false); }
  };
  return (
    <section className="space-y-3" aria-label="מוצרים דומים לבדיקה">
      <button className="btn-outline text-sm inline-flex items-center gap-2 disabled:opacity-60" disabled={data.isFetching} onClick={() => void data.refetch()}>
        {data.isFetching ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Layers size={16} aria-hidden />} מוצרים דומים לבדיקה
      </button>
      <p className="text-xs text-forest-500">מוצרים פעילים באותה קטגוריה ראשית עם כותרות דומות (עברית/אנגלית), אותו סוג מוצר וטווח מחיר קרוב (עד ₪25 או 15%). בדיקה ידנית בלבד.</p>
      {data.isError && <p role="alert" className="text-sm text-error-600">{msg(data.error)}</p>}
      {clusters && clusters.length === 0 && <p role="status" className="text-sm text-forest-600">לא נמצאו אשכולות דומים לבדיקה.</p>}
      {clusters?.map((c) => {
        const ids = c.rows.map((r) => r.id);
        return (
          <div key={ids.slice().sort().join("|")} className="rounded-2xl border border-cream-200 bg-white p-4 space-y-3">
            <p className="text-xs text-forest-500">{getCategory(c.rows[0]!.category)?.label} / {getSubcategory(c.rows[0]!.category, c.rows[0]!.subcategory)?.label} · {c.reason}</p>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {c.rows.map((r) => (
                <li key={r.id} className="rounded-xl border border-cream-200 p-2 space-y-2">
                  <div className="flex gap-3"><Thumb r={r} />
                    <div className="min-w-0 text-sm">
                      <p className="line-clamp-2 font-medium text-forest-800">{r.title}</p>
                      <p className="text-xs text-forest-500">{sourceLabel(r.source, null)} · {r.price === null ? "—" : formatPrice(r.price)}</p>
                      <p className="text-xs text-forest-500">דירוג {r.rating ?? "—"} · הזמנות {r.orders ?? "—"} · קליקים {data.data?.clicks.get(r.id) ?? 0}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button className="btn-outline text-xs disabled:opacity-60" disabled={busy} onClick={() => setConfirm({ keep: r.id, others: c.rows.filter((x) => x.id !== r.id), mode: "hide" })}>שמור מוצר זה והשבת את השאר</button>
                    <button className="text-xs text-error-600 underline disabled:opacity-60" disabled={busy} onClick={() => setConfirm({ keep: r.id, others: c.rows.filter((x) => x.id !== r.id), mode: "delete" })}>שמור ומחק את השאר</button>
                    <a className="text-xs text-forest-600 underline" href={`/product/${r.id}`} target="_blank" rel="noreferrer">פתח מוצר</a>
                  </div>
                </li>
              ))}
            </ul>
            <button className="btn-outline text-sm disabled:opacity-60" disabled={busy} onClick={() => void act(() => ignoreCluster(ids), "סומן כלא כפול")}>לא כפול (התעלם)</button>
          </div>
        );
      })}
      {confirm && (
        <ConfirmDialog
          text={confirm.mode === "hide" ? `להשבית ${confirm.others.length} מוצרים דומים ולהשאיר פעיל רק את הנבחר? אפשר להחזיר אותם מהרשימה.` : `למחוק לצמיתות ${confirm.others.length} מוצרים דומים ולהשאיר רק את הנבחר?`}
          onCancel={() => setConfirm(null)}
          onConfirm={() => { const c = confirm; setConfirm(null); void act(() => (c.mode === "hide" ? bulkSetActive(c.others.map((o) => o.id), false) : bulkDelete(c.others.map((o) => o.id))), c.mode === "hide" ? "המוצרים הושבתו" : "המוצרים נמחקו"); }}
        />
      )}
    </section>
  );
}

export function CatalogMaintenance() {
  return (
    <details className="mb-6 rounded-2xl border border-cream-200 bg-white/60 p-4" data-testid="catalog-maintenance">
      <summary className="cursor-pointer text-sm font-semibold text-forest-700 inline-flex items-center gap-2"><Search size={16} aria-hidden /> תחזוקת קטלוג: סריקת מחירים, כפילויות ומוצרים דומים</summary>
      <div className="mt-4 space-y-8">
        <Scanner />
        <hr className="border-cream-200" />
        <ExactDuplicates />
        <hr className="border-cream-200" />
        <SimilarQueue />
      </div>
    </details>
  );
}

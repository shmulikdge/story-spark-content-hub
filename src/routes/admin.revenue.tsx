import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ExternalLink, Wallet, BadgeCheck } from "lucide-react";
import { AddButton, AdminCard, AdminHeader, AdminModal, EmptyState, Field, LoadingState } from "@/components/admin/ui";
import { useAffiliateClicks, useAffiliateEarnings, useAffiliateMutations, useAffiliateSources } from "@/hooks/useAffiliate";
import {
  STATUS_LABEL, applyWithdrawal, emptyEarning, isHttpUrl, monthStart, normalizeDomains, summarizeSources, totalsByCurrency,
  type AffiliateSource, type Earning, type PayoutStatus, type SourceSummary,
} from "@/lib/affiliate";
import { isValidSourceSlug, toSourceSlug } from "@/lib/sources";

export const Route = createFileRoute("/admin/revenue")({
  component: AdminRevenue,
});

const money = (n: number, cur: string) => `${n.toLocaleString("he-IL", { maximumFractionDigits: 2, minimumFractionDigits: 2 })} ${cur}`;

function Kpi({ label, values, tone }: { label: string; values: Record<string, number>; tone?: string }) {
  const entries = Object.entries(values);
  return (
    <div className="bg-white rounded-2xl border border-cream-200 p-5 shadow-sm">
      <p className="text-sm text-forest-500">{label}</p>
      {entries.length === 0 ? (
        <p className="mt-1 text-2xl font-bold text-forest-800">0.00</p>
      ) : (
        entries.map(([cur, v]) => (
          <p key={cur} className={`mt-1 text-2xl font-bold ${tone ?? "text-forest-800"}`}>{money(v, cur)}</p>
        ))
      )}
    </div>
  );
}

type Mode = "balance" | "withdraw";

function AdminRevenue() {
  const sources = useAffiliateSources();
  const earnings = useAffiliateEarnings();
  const clicks = useAffiliateClicks();
  const { saveEarning, saveSource } = useAffiliateMutations();
  const [edit, setEdit] = useState<{ source: AffiliateSource; mode: Mode } | null>(null);
  const [newSource, setNewSource] = useState<AffiliateSource | null>(null);

  const rows = earnings.data ?? [];
  const summaries = useMemo(
    () => summarizeSources(sources.data ?? [], rows, clicks.data ?? {}),
    [sources.data, rows, clicks.data],
  );
  const totals = useMemo(() => totalsByCurrency(rows), [rows]);
  const pick = (k: "earned" | "approved" | "pending" | "withdrawn") =>
    Object.fromEntries(Object.entries(totals).map(([c, t]) => [c, t[k]]));

  const loading = sources.isPending || earnings.isPending;
  const failed = sources.isError || earnings.isError;

  return (
    <div className="animate-fade-in">
      <AdminHeader
        title="הכנסות ותשלומים"
        subtitle="יתרות הרשתות מתעדכנות ידנית (הרשתות לא חושפות API אחיד). ספירת הקליקים נאספת אוטומטית"
        action={<AddButton label="רשת חדשה" onClick={() => setNewSource({ slug: "", display_name: "", base_domains: [], is_active: true, default_commission_rate: null, min_payout_amount: 0, payout_currency: "USD", payout_method: null, dashboard_url: null })} />}
      />

      {failed && (
        <p role="alert" className="mb-4 rounded-xl bg-error-600/10 p-3 text-sm text-error-600">
          הטעינה נכשלה. ודאו שמיגרציית affiliate_dashboard הורצה ב-Lovable.
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6" data-testid="revenue-kpis">
        <Kpi label="סה״כ הרווחים" values={pick("earned")} />
        <Kpi label="מאושר / זמין למשיכה" values={pick("approved")} tone="text-success-600" />
        <Kpi label="ממתין לאישור" values={pick("pending")} />
        <Kpi label="נמשך עד כה" values={pick("withdrawn")} />
      </div>

      <AdminCard>
        {loading ? <LoadingState /> : summaries.length === 0 ? <EmptyState text="אין רשתות. הוסיפו רשת חדשה" /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-cream-50 text-forest-600">
                <tr>
                  <th className="p-3 text-start">רשת</th>
                  <th className="p-3 text-start">ממתין</th>
                  <th className="p-3 text-start">מאושר</th>
                  <th className="p-3 text-start min-w-[200px]">סף משיכה</th>
                  <th className="p-3 text-start">קליקים</th>
                  <th className="p-3 text-start">פעולות</th>
                </tr>
              </thead>
              <tbody>
                {summaries.map((s) => <SourceRow key={s.source.slug} s={s} onEdit={(mode) => setEdit({ source: s.source, mode })} />)}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {edit && (
        <BalanceModal
          source={edit.source}
          mode={edit.mode}
          rows={rows}
          saving={saveEarning.isPending}
          onClose={() => setEdit(null)}
          onSave={async (e) => {
            try {
              await saveEarning.mutateAsync(e);
              toast.success("נשמר");
              setEdit(null);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "השמירה נכשלה");
            }
          }}
        />
      )}
      {newSource && (
        <SourceModal
          initial={newSource}
          existing={(sources.data ?? []).map((s) => s.slug)}
          saving={saveSource.isPending}
          onClose={() => setNewSource(null)}
          onSave={async (s) => {
            try {
              await saveSource.mutateAsync(s);
              toast.success("הרשת נשמרה");
              setNewSource(null);
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "השמירה נכשלה");
            }
          }}
        />
      )}
    </div>
  );
}

function SourceRow({ s, onEdit }: { s: SourceSummary; onEdit: (m: Mode) => void }) {
  const { source } = s;
  const cur = source.payout_currency;
  return (
    <tr className="border-t border-cream-100 align-top">
      <td className="p-3">
        <div className="font-semibold text-forest-800">{source.display_name}</div>
        {source.payout_method && <div className="text-xs text-forest-400">{source.payout_method}</div>}
        {!source.is_active && <div className="text-xs text-forest-400">לא פעיל</div>}
      </td>
      <td className="p-3 whitespace-nowrap">{money(s.pending, cur)}</td>
      <td className="p-3 whitespace-nowrap font-semibold">{money(s.approved, cur)}</td>
      <td className="p-3">
        <div className="flex items-center justify-between text-xs text-forest-500 mb-1">
          <span>{money(s.approved, cur)} / {money(source.min_payout_amount, cur)}</span>
          <span>{Math.round(s.progress * 100)}%</span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(s.progress * 100)}
          className="h-2 w-full overflow-hidden rounded-full bg-cream-200"
        >
          <div className={`h-full ${s.eligible ? "bg-success-600" : "bg-terra-500"}`} style={{ width: `${s.progress * 100}%` }} />
        </div>
        {s.eligible && (
          <span data-testid="eligible-badge" className="mt-2 inline-flex items-center gap-1 rounded-full bg-success-600/10 px-2 py-0.5 text-xs font-semibold text-success-600">
            <BadgeCheck size={14} aria-hidden /> זכאי למשיכה
          </span>
        )}
      </td>
      <td className="p-3">{s.clicks.toLocaleString("he-IL")}</td>
      <td className="p-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-outline text-xs py-1.5" onClick={() => onEdit("balance")}>עדכון יתרה</button>
          <button type="button" className="btn-outline text-xs py-1.5" onClick={() => onEdit("withdraw")}>
            <Wallet size={14} aria-hidden /> רישום משיכה
          </button>
          {source.dashboard_url && isHttpUrl(source.dashboard_url) && (
            <a href={source.dashboard_url} target="_blank" rel="noopener noreferrer" className="btn-outline text-xs py-1.5">
              <ExternalLink size={14} aria-hidden /> לדשבורד הרשת
            </a>
          )}
        </div>
      </td>
    </tr>
  );
}

function BalanceModal({ source, mode, rows, saving, onClose, onSave }: {
  source: AffiliateSource; mode: Mode; rows: Earning[]; saving: boolean; onClose: () => void; onSave: (e: Earning) => void;
}) {
  const [month, setMonth] = useState(monthStart().slice(0, 7));
  const period = `${month}-01`;
  const current = rows.find((r) => r.source_slug === source.slug && r.period_month === period) ?? emptyEarning(source, period);
  const [d, setD] = useState<Earning>(current);
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState("");

  const changeMonth = (m: string) => {
    setMonth(m);
    setD(rows.find((r) => r.source_slug === source.slug && r.period_month === `${m}-01`) ?? emptyEarning(source, `${m}-01`));
  };
  const field = (k: "pending_amount" | "approved_amount" | "withdrawn_amount") => (
    <input
      type="number" min="0" step="0.01" dir="ltr" className="input-field"
      value={d[k]} onChange={(e) => setD({ ...d, [k]: Math.max(0, Number(e.target.value) || 0) })}
    />
  );

  const submit = () => {
    setError("");
    try {
      if (mode === "withdraw") onSave(applyWithdrawal(d, Number(amount), date));
      else onSave({ ...d, period_month: period, currency: source.payout_currency });
    } catch (e) {
      setError(e instanceof Error ? e.message : "שגיאה");
    }
  };

  return (
    <AdminModal
      title={`${mode === "withdraw" ? "רישום משיכה" : "עדכון יתרה"} · ${source.display_name}`}
      onClose={onClose}
      onSubmit={submit}
      saving={saving}
    >
      <Field label="חודש">
        <input type="month" required dir="ltr" className="input-field" value={month} onChange={(e) => changeMonth(e.target.value)} />
      </Field>
      {mode === "balance" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`ממתין (${source.payout_currency})`}>{field("pending_amount")}</Field>
            <Field label={`מאושר וזמין (${source.payout_currency})`} hint="מה שאושר ועדיין לא נמשך">{field("approved_amount")}</Field>
            <Field label={`נמשך (${source.payout_currency})`}>{field("withdrawn_amount")}</Field>
            <Field label="סטטוס">
              <select className="input-field" value={d.payout_status} onChange={(e) => setD({ ...d, payout_status: e.target.value as PayoutStatus })}>
                {(Object.keys(STATUS_LABEL) as PayoutStatus[]).map((k) => <option key={k} value={k}>{STATUS_LABEL[k]}</option>)}
              </select>
            </Field>
          </div>
          <Field label="תאריך תשלום">
            <input type="date" dir="ltr" className="input-field" value={d.payout_date ?? ""} onChange={(e) => setD({ ...d, payout_date: e.target.value || null })} />
          </Field>
        </>
      ) : (
        <>
          <p className="text-sm text-forest-500">זמין בחודש זה: {money(d.approved_amount, source.payout_currency)}. הסכום יועבר מ"מאושר" ל"נמשך".</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`סכום שנמשך (${source.payout_currency})`}>
              <input type="number" required min="0.01" step="0.01" dir="ltr" className="input-field" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </Field>
            <Field label="תאריך המשיכה">
              <input type="date" required dir="ltr" className="input-field" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
          </div>
        </>
      )}
      <Field label="הערות">
        <textarea rows={2} className="input-field" value={d.notes ?? ""} onChange={(e) => setD({ ...d, notes: e.target.value || null })} />
      </Field>
      {error && <p role="alert" className="text-sm font-semibold text-error-600">{error}</p>}
    </AdminModal>
  );
}

function SourceModal({ initial, existing, saving, onClose, onSave }: {
  initial: AffiliateSource; existing: string[]; saving: boolean; onClose: () => void; onSave: (s: AffiliateSource) => void;
}) {
  const [d, setD] = useState(initial);
  const [domains, setDomains] = useState("");
  const [error, setError] = useState("");
  const submit = () => {
    const slug = d.slug || toSourceSlug(d.display_name);
    if (!isValidSourceSlug(slug)) return setError("שם הרשת חייב להכיל אותיות לטיניות או ספרות");
    if (existing.includes(slug)) return setError("רשת עם המזהה הזה כבר קיימת");
    if (d.dashboard_url && !isHttpUrl(d.dashboard_url)) return setError("קישור הדשבורד חייב להתחיל ב-https://");
    onSave({ ...d, slug, base_domains: normalizeDomains(domains), dashboard_url: d.dashboard_url || null });
  };
  return (
    <AdminModal title="רשת שותפים חדשה" onClose={onClose} onSubmit={submit} saving={saving}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="שם תצוגה"><input required className="input-field" value={d.display_name} onChange={(e) => setD({ ...d, display_name: e.target.value, slug: toSourceSlug(e.target.value) })} placeholder="Temu" /></Field>
        <Field label="מזהה (slug)" hint="נוצר אוטומטית"><input dir="ltr" className="input-field" value={d.slug} onChange={(e) => setD({ ...d, slug: toSourceSlug(e.target.value) })} /></Field>
        <Field label="דומיינים לזיהוי אוטומטי" hint="מופרדים בפסיק, למשל temu.com, share.temu.com">
          <input dir="ltr" className="input-field" value={domains} onChange={(e) => setDomains(e.target.value)} />
        </Field>
        <Field label="קישור לדשבורד הרשת"><input dir="ltr" className="input-field" value={d.dashboard_url ?? ""} onChange={(e) => setD({ ...d, dashboard_url: e.target.value })} placeholder="https://" /></Field>
        <Field label="סף משיכה מינימלי"><input type="number" min="0" step="0.01" dir="ltr" className="input-field" value={d.min_payout_amount} onChange={(e) => setD({ ...d, min_payout_amount: Number(e.target.value) || 0 })} /></Field>
        <Field label="מטבע">
          <select className="input-field" value={d.payout_currency} onChange={(e) => setD({ ...d, payout_currency: e.target.value })}>
            {["USD", "ILS", "EUR", "GBP"].map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="עמלה ברירת מחדל (%)"><input type="number" min="0" max="100" step="0.01" dir="ltr" className="input-field" value={d.default_commission_rate ?? ""} onChange={(e) => setD({ ...d, default_commission_rate: e.target.value === "" ? null : Number(e.target.value) })} /></Field>
        <Field label="שיטת משיכה"><input className="input-field" value={d.payout_method ?? ""} onChange={(e) => setD({ ...d, payout_method: e.target.value || null })} placeholder="PayPal" /></Field>
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-error-600">{error}</p>}
    </AdminModal>
  );
}

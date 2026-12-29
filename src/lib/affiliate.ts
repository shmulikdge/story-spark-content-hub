import { SOURCES, type SourceDef } from "@/lib/sources";

export interface AffiliateSource {
  slug: string;
  display_name: string;
  base_domains: string[];
  is_active: boolean;
  default_commission_rate: number | null;
  min_payout_amount: number;
  payout_currency: string;
  payout_method: string | null;
  dashboard_url: string | null;
  affiliate_param?: string | null;
  affiliate_tag?: string | null;
  api_enabled?: boolean;
  category?: string | null;
  integration_type?: string | null;
  status?: string | null;
  signup_url?: string | null;
  sort_order?: number | null;
}

export type PayoutStatus = "pending" | "eligible" | "requested" | "paid";

export interface Earning {
  id?: string;
  source_slug: string;
  period_month: string; // YYYY-MM-01
  pending_amount: number;
  approved_amount: number;
  withdrawn_amount: number;
  currency: string;
  payout_status: PayoutStatus;
  payout_date: string | null;
  notes: string | null;
}

export const STATUS_LABEL: Record<PayoutStatus, string> = {
  pending: "בהמתנה",
  eligible: "זכאי למשיכה",
  requested: "בקשה נשלחה",
  paid: "שולם",
};

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

export const monthStart = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;

/** נרמול שורה מהמסד (numeric מגיע לפעמים כמחרוזת). */
export function normalizeEarning(r: Record<string, unknown>): Earning {
  return {
    id: r["id"] as string | undefined,
    source_slug: String(r["source_slug"]),
    period_month: String(r["period_month"]).slice(0, 10),
    pending_amount: num(r["pending_amount"]),
    approved_amount: num(r["approved_amount"]),
    withdrawn_amount: num(r["withdrawn_amount"]),
    currency: String(r["currency"] ?? "USD"),
    payout_status: (r["payout_status"] as PayoutStatus) ?? "pending",
    payout_date: (r["payout_date"] as string | null) ?? null,
    notes: (r["notes"] as string | null) ?? null,
  };
}

export interface Totals {
  earned: number;
  approved: number;
  pending: number;
  withdrawn: number;
}

/** approved = אושר וזמין למשיכה; withdrawn = כבר נמשך. סה"כ הרווחים = ממתין + זמין + נמשך. */
export function totalsByCurrency(rows: Earning[]): Record<string, Totals> {
  const out: Record<string, Totals> = {};
  for (const r of rows) {
    const t = (out[r.currency] ??= { earned: 0, approved: 0, pending: 0, withdrawn: 0 });
    t.pending += r.pending_amount;
    t.approved += r.approved_amount;
    t.withdrawn += r.withdrawn_amount;
    t.earned += r.pending_amount + r.approved_amount + r.withdrawn_amount;
  }
  return out;
}

export interface SourceSummary extends Totals {
  source: AffiliateSource;
  clicks: number;
  progress: number; // 0..1
  eligible: boolean;
}

/** סיכום לכל רשת. סוכמים רק שורות במטבע המשיכה של הרשת, כדי לא לערבב מטבעות. */
export function summarizeSources(sources: AffiliateSource[], rows: Earning[], clicks: Record<string, number>): SourceSummary[] {
  return sources.map((source) => {
    const mine = rows.filter((r) => r.source_slug === source.slug && r.currency === source.payout_currency);
    const t = totalsByCurrency(mine)[source.payout_currency] ?? { earned: 0, approved: 0, pending: 0, withdrawn: 0 };
    const min = source.min_payout_amount;
    const progress = min > 0 ? Math.min(1, t.approved / min) : t.approved > 0 ? 1 : 0;
    return { source, ...t, clicks: clicks[source.slug] ?? 0, progress, eligible: t.approved > 0 && t.approved >= min };
  });
}

export function countClicks(rows: Array<{ source_slug: string }>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) out[r.source_slug] = (out[r.source_slug] ?? 0) + 1;
  return out;
}

/** רישום משיכה: מעביר סכום מ"זמין" ל"נמשך" בחודש הנתון. מחזיר שגיאה אם הסכום חורג מהזמין. */
export function applyWithdrawal(row: Earning, amount: number, date: string): Earning {
  if (!(amount > 0)) throw new Error("סכום המשיכה חייב להיות גדול מ-0");
  if (amount > row.approved_amount + 1e-9) throw new Error("סכום המשיכה גדול מהיתרה המאושרת");
  return {
    ...row,
    approved_amount: Math.round((row.approved_amount - amount) * 100) / 100,
    withdrawn_amount: Math.round((row.withdrawn_amount + amount) * 100) / 100,
    payout_status: "paid",
    payout_date: date,
  };
}

export const emptyEarning = (source: AffiliateSource, month = monthStart()): Earning => ({
  source_slug: source.slug,
  period_month: month,
  pending_amount: 0,
  approved_amount: 0,
  withdrawn_amount: 0,
  currency: source.payout_currency,
  payout_status: "pending",
  payout_date: null,
  notes: null,
});

/** מזהה מקור לפי הקישור: קודם הרשימה המובנית, אחר כך המקורות שהוגדרו במסד (base_domains). */
export function detectSourceWith(url: string, custom: AffiliateSource[] = []): { slug: string; label: string } | null {
  let host: string;
  try {
    host = new URL(url.trim()).hostname.toLowerCase();
  } catch {
    return null;
  }
  const builtin: SourceDef | undefined = SOURCES.find((s) => s.hosts.some((re) => re.test(host)));
  if (builtin) return { slug: builtin.slug, label: builtin.label };
  const hit = custom.find((s) => s.base_domains.some((d) => host === d.toLowerCase() || host.endsWith(`.${d.toLowerCase()}`)));
  return hit ? { slug: hit.slug, label: hit.display_name } : null;
}

export const normalizeDomains = (input: string): string[] =>
  Array.from(new Set(input.split(/[\s,]+/).map((d) => d.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "")).filter(Boolean)));

export const isHttpUrl = (u: string) => {
  try {
    return /^https?:$/.test(new URL(u).protocol);
  } catch {
    return false;
  }
};

import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminCard, AdminHeader, LoadingState } from "@/components/admin/ui";
import { useAffiliateSources } from "@/hooks/useAffiliate";
import { isValidAffiliateParam, applyAffiliateTag } from "@/lib/offers";
import { supabase } from "@/lib/supabase";
import { supabase as fnClient } from "@/integrations/supabase/client";
import type { AffiliateSource } from "@/lib/affiliate";
import { sanitizeRel, ruleFor, type StoreRule } from "@/lib/compliance";
import { useStoreRules } from "@/hooks/useStoreRules";

export const Route = createFileRoute("/admin/stores")({ component: StoresPage });

const CATEGORY_LABEL: Record<string, string> = { global_marketplace: "מרקטפלייס גלובלי", pet_specialty: "חנויות חיות", israel: "ישראל", network: "רשת שותפים", custom: "מותאם" };
const STATUS_LABEL: Record<string, string> = { not_registered: "לא רשום", pending: "ממתין", active: "פעיל", paused: "מושהה" };
const INTEGRATION_LABEL: Record<string, string> = { api_sync: "סנכרון API", csv_feed: "קובץ CSV", manual_link: "קישור ידני" };
const IMAGE_LABEL: Record<string, string> = { mirror_allowed: "העתקה לאחסון מותרת", hotlink_only: "הטמעה מקישור בלבד", api_only: "רק מה-API" };
const statusTone: Record<string, string> = { active: "bg-success-100 text-success-700", pending: "bg-warning-100 text-warning-700", paused: "bg-cream-200 text-forest-600", not_registered: "bg-cream-200 text-forest-500" };
const httpUrl = (u: string) => /^https?:\/\//i.test(u.trim());

interface Extra { notes: string; compliance_notes: string }

function StoreRow({ s, rule, extra }: { s: AffiliateSource; rule: StoreRule; extra: Extra }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    display_name: s.display_name,
    category: s.category ?? "custom",
    integration_type: s.integration_type ?? "manual_link",
    status: s.status ?? "not_registered",
    signup_url: s.signup_url ?? "",
    dashboard_url: s.dashboard_url ?? "",
    affiliate_param: s.affiliate_param ?? "",
    affiliate_tag: s.affiliate_tag ?? "",
    commission: s.default_commission_rate == null ? "" : String(s.default_commission_rate),
    api_enabled: !!s.api_enabled,
    is_active: s.is_active,
    notes: extra.notes,
    compliance_notes: extra.compliance_notes,
    allow_static_price: rule.allow_static_price,
    image_policy: rule.image_policy,
    link_rel: rule.link_rel,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((o) => ({ ...o, [k]: v }));
  const save = useMutation({
    mutationFn: async () => {
      const param = f.affiliate_param.trim(); const tag = f.affiliate_tag.trim();
      if (!f.display_name.trim()) throw new Error("חסר שם לחנות");
      if (param && !isValidAffiliateParam(param)) throw new Error("שם הפרמטר: אותיות לטיניות, ספרות, נקודה, מקף או קו תחתון (עד 40)");
      if ((param && !tag) || (!param && tag)) throw new Error("יש למלא גם פרמטר וגם ערך, או להשאיר את שניהם ריקים");
      if (tag.length > 120) throw new Error("הערך ארוך מדי");
      for (const u of [f.signup_url, f.dashboard_url]) if (u.trim() && !httpUrl(u)) throw new Error("כתובת חייבת להתחיל ב-https://");
      const comm = f.commission.trim() === "" ? null : Number(f.commission);
      if (comm !== null && (!Number.isFinite(comm) || comm < 0 || comm > 100)) throw new Error("עמלה: מספר בין 0 ל-100");
      const r1 = await supabase.from("affiliate_sources").update({
        display_name: f.display_name.trim(), category: f.category, integration_type: f.integration_type, status: f.status,
        signup_url: f.signup_url.trim() || null, dashboard_url: f.dashboard_url.trim() || null,
        affiliate_param: param || null, affiliate_tag: tag || null, default_commission_rate: comm, api_enabled: f.api_enabled, is_active: f.is_active,
      } as never).eq("slug", s.slug);
      if (r1.error) throw new Error(r1.error.message);
      const r2 = await supabase.from("store_compliance_rules" as never).upsert({ slug: s.slug, allow_static_price: f.allow_static_price, image_policy: f.image_policy, link_rel: sanitizeRel(f.link_rel), updated_at: new Date().toISOString() } as never);
      if (r2.error) throw new Error(r2.error.message);
      const r3 = await supabase.from("store_private_notes" as never).upsert({ slug: s.slug, notes: f.notes.trim() || null, compliance_notes: f.compliance_notes.trim() || null, updated_at: new Date().toISOString() } as never);
      if (r3.error) throw new Error(r3.error.message);
    },
    onSuccess: () => {
      toast.success(`${f.display_name} נשמר`);
      void qc.invalidateQueries({ queryKey: ["affiliate"] });
      void qc.invalidateQueries({ queryKey: ["store-rules"] });
      void qc.invalidateQueries({ queryKey: ["store-admin-extra"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "השמירה נכשלה"),
  });
  const example = applyAffiliateTag("https://example.com/item/123", { slug: s.slug, affiliate_param: f.affiliate_param, affiliate_tag: f.affiliate_tag });
  const field = "input-field w-full";
  const lbl = "block text-xs font-medium text-forest-600 mb-1";
  return (
    <li className="p-4 space-y-3" data-testid={`store-${s.slug}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="font-semibold text-forest-800 text-start" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {f.display_name} <span className="text-xs text-forest-400" dir="ltr">{s.slug}</span>
        </button>
        <span className={`tag-pill ${statusTone[f.status] ?? ""}`}>{STATUS_LABEL[f.status] ?? f.status}</span>
        <span className="tag-pill bg-cream-100 text-forest-600">{CATEGORY_LABEL[f.category] ?? f.category}</span>
        <span className="tag-pill bg-cream-100 text-forest-600">{INTEGRATION_LABEL[f.integration_type] ?? f.integration_type}</span>
        <div className="flex flex-wrap gap-2 ms-auto">
          {f.signup_url && httpUrl(f.signup_url) ? <a className="btn-outline text-sm" href={f.signup_url} target="_blank" rel="noopener noreferrer">הרשמה לתוכנית</a> : <span className="text-xs text-forest-400 self-center">אין קישור הרשמה</span>}
          {f.dashboard_url && httpUrl(f.dashboard_url) && <a className="btn-outline text-sm" href={f.dashboard_url} target="_blank" rel="noopener noreferrer">אזור אישי</a>}
          <Link to="/admin/products" search={{ store: s.slug }} className="btn-outline text-sm">מוצרים מהחנות</Link>
          <button type="button" className="btn-outline text-sm" onClick={() => setOpen((o) => !o)}>{open ? "סגירה" : "עריכה"}</button>
        </div>
      </div>
      {open && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div><label className={lbl}>שם</label><input className={field} value={f.display_name} onChange={(e) => set("display_name", e.target.value)} /></div>
          <div><label className={lbl}>קטגוריה</label><select className={field} value={f.category} onChange={(e) => set("category", e.target.value)}>{Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div><label className={lbl}>סוג אינטגרציה</label><select className={field} value={f.integration_type} onChange={(e) => set("integration_type", e.target.value)}>{Object.entries(INTEGRATION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div><label className={lbl}>סטטוס</label><select className={field} value={f.status} onChange={(e) => set("status", e.target.value)}>{Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div><label className={lbl}>קישור הרשמה</label><input dir="ltr" className={field} value={f.signup_url} onChange={(e) => set("signup_url", e.target.value)} placeholder="https://" /></div>
          <div><label className={lbl}>קישור לאזור האישי</label><input dir="ltr" className={field} value={f.dashboard_url} onChange={(e) => set("dashboard_url", e.target.value)} placeholder="https://" /></div>
          <div><label className={lbl}>פרמטר שותפים בקישור</label><input dir="ltr" aria-label={`פרמטר שותפים ${s.display_name}`} className={field} value={f.affiliate_param} onChange={(e) => set("affiliate_param", e.target.value)} placeholder="tag" /></div>
          <div><label className={lbl}>מזהה שותף (Tracking ID)</label><input dir="ltr" aria-label={`מזהה שותף ${s.display_name}`} className={field} value={f.affiliate_tag} onChange={(e) => set("affiliate_tag", e.target.value)} placeholder="mysite-21" /></div>
          <div><label className={lbl}>עמלה ברירת מחדל (%)</label><input dir="ltr" inputMode="decimal" className={field} value={f.commission} onChange={(e) => set("commission", e.target.value)} /></div>
          <div><label className={lbl}>מדיניות תמונות</label><select className={field} value={f.image_policy} onChange={(e) => set("image_policy", e.target.value as StoreRule["image_policy"])}>{Object.entries(IMAGE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          <div><label className={lbl}>rel בקישורים</label><input dir="ltr" className={field} value={f.link_rel} onChange={(e) => set("link_rel", e.target.value)} /><span className="text-xs text-forest-400">תמיד כולל sponsored nofollow noopener</span></div>
          <div className="flex flex-col gap-2 justify-end text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.allow_static_price} onChange={(e) => set("allow_static_price", e.target.checked)} /> מותר להציג מחיר שמור</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.api_enabled} onChange={(e) => set("api_enabled", e.target.checked)} /> סנכרון API</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_active} onChange={(e) => set("is_active", e.target.checked)} /> פעילה בחיפוש מאוחד</label>
          </div>
          <div className="sm:col-span-2 lg:col-span-3 grid gap-3 sm:grid-cols-2">
            <div><label className={lbl}>הערות (פרטי, לא מוצג באתר)</label><textarea className={field} rows={2} value={f.notes} onChange={(e) => set("notes", e.target.value)} /></div>
            <div><label className={lbl}>הערות ציות לתנאי התוכנית (פרטי)</label><textarea className={field} rows={2} value={f.compliance_notes} onChange={(e) => set("compliance_notes", e.target.value)} /></div>
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-3">
            <span className="text-xs text-forest-500" dir="ltr">{f.affiliate_param && f.affiliate_tag ? example : ""}</span>
            <button type="button" className="btn-primary text-sm ms-auto" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending && <Loader2 className="w-4 h-4 animate-spin" />} שמירה</button>
          </div>
        </div>
      )}
    </li>
  );
}

interface Flagged { id: string; product_id: string; store: string; link_status: string; in_stock: boolean; sync_error: string | null; link_checked_at: string | null; products: { title: string } | null }

function HealthPanel() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<"" | "sync" | "links">("");
  const flagged = useQuery({
    queryKey: ["offers", "flagged"],
    queryFn: async (): Promise<Flagged[]> => {
      const { data, error } = await supabase.from("product_offers").select("id,product_id,store,link_status,in_stock,sync_error,link_checked_at,products(title)").or("link_status.eq.broken,in_stock.eq.false,sync_error.not.is.null").limit(200);
      if (error) throw error;
      return (data ?? []) as Flagged[];
    },
  });
  const run = async (mode: "sync" | "links") => {
    setBusy(mode);
    try {
      const { data, error } = await fnClient.functions.invoke("sync-offers", { body: { mode } });
      if (error) throw new Error("פונקציית הסנכרון לא זמינה או שאין הרשאה");
      const r = data as Record<string, number>;
      toast.success(mode === "sync" ? `עודכנו ${r.updated}, נכשלו ${r.failed}, דולגו ${r.skipped}` : `תקינים ${r.ok}, שבורים ${r.broken}, לא ידוע ${r.unknown}${r.remaining ? ` (נותרו ${r.remaining}, הריצו שוב)` : ""}`);
      await qc.invalidateQueries({ queryKey: ["offers"] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "הפעולה נכשלה");
    } finally { setBusy(""); }
  };
  return (
    <AdminCard>
      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-semibold text-forest-800 me-auto">בריאות קישורים וסנכרון</h2>
          <button className="btn-primary text-sm" disabled={!!busy} onClick={() => void run("sync")}>{busy === "sync" && <Loader2 className="w-4 h-4 animate-spin" />} סנכרון מחיר ומלאי (חנויות API)</button>
          <button className="btn-outline text-sm" disabled={!!busy} onClick={() => void run("links")}>{busy === "links" && <Loader2 className="w-4 h-4 animate-spin" />} בדיקת קישורים</button>
        </div>
        <p className="text-xs text-forest-400">הסנכרון מעדכן מחיר ומלאי רק בחנויות עם סנכרון API ומזהה מוצר. הצעה שחנות ה-API לא מחזירה מסומנת כלא זמינה ומחירה מוסתר. בדיקת קישורים מסמנת "שבור" רק על 404/410; חסימות בוטים מסומנות "לא ידוע".</p>
        {flagged.isPending ? <LoadingState /> : flagged.data?.length ? (
          <ul className="divide-y divide-cream-200 text-sm border border-cream-200 rounded-xl" data-testid="flagged-offers">
            {flagged.data.map((o) => (
              <li key={o.id} className="p-2 flex flex-wrap gap-2 items-baseline">
                <Link to="/product/$productId" params={{ productId: o.product_id }} className="font-medium text-forest-800 underline">{o.products?.title ?? o.product_id}</Link>
                <span className="text-forest-500">{o.store}</span>
                {o.link_status === "broken" && <span className="tag-pill bg-error-100 text-error-700">קישור שבור</span>}
                {!o.in_stock && <span className="tag-pill bg-warning-100 text-warning-700">לא במלאי</span>}
                {o.sync_error && <span className="tag-pill bg-cream-200 text-forest-600">שגיאת סנכרון</span>}
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-success-700">לא סומנו הצעות בעייתיות.</p>}
      </div>
    </AdminCard>
  );
}

function StoresPage() {
  const sources = useAffiliateSources();
  const rules = useStoreRules();
  const extras = useQuery({
    queryKey: ["store-admin-extra"],
    queryFn: async (): Promise<Record<string, Extra>> => {
      const { data, error } = await supabase.from("store_private_notes" as never).select("slug,notes,compliance_notes");
      if (error) throw error;
      return Object.fromEntries(((data ?? []) as unknown as Array<{ slug: string; notes: string | null; compliance_notes: string | null }>).map((r) => [r.slug, { notes: r.notes ?? "", compliance_notes: r.compliance_notes ?? "" }]));
    },
  });
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const list = (sources.data ?? [])
    .filter((s) => !status || (s.status ?? "not_registered") === status)
    .filter((s) => !category || (s.category ?? "custom") === category)
    .sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
  const chip = (active: boolean) => `px-3 py-1.5 rounded-full text-sm border ${active ? "bg-forest-700 text-cream-50 border-forest-700" : "bg-white text-forest-700 border-cream-300"}`;
  const ready = !sources.isPending && !rules.isPending && !extras.isPending;
  return (
    <div className="animate-fade-in space-y-6">
      <AdminHeader title="חנויות ושותפים" subtitle="ספריית תוכניות שותפים, תגי מעקב וכללי ציות לכל חנות" />
      <AdminCard>
        <div className="p-4 flex flex-wrap gap-2" role="group" aria-label="סינון חנויות">
          {[["", "הכל"], ["active", "פעיל"], ["pending", "ממתין"], ["not_registered", "לא רשום"], ["paused", "מושהה"]].map(([k, v]) => <button key={k} type="button" className={chip(status === k)} onClick={() => setStatus(k)}>{v}</button>)}
          <span className="w-px bg-cream-300 mx-1" />
          {[["", "כל הקטגוריות"], ...Object.entries(CATEGORY_LABEL)].map(([k, v]) => <button key={k} type="button" className={chip(category === k)} onClick={() => setCategory(k)}>{v}</button>)}
        </div>
        {!ready ? <LoadingState /> : (
          <ul className="divide-y divide-cream-200">
            {list.map((s) => <StoreRow key={s.slug} s={s} rule={ruleFor(rules.data, s.slug)} extra={extras.data?.[s.slug] ?? { notes: "", compliance_notes: "" }} />)}
            {!list.length && <li className="p-6 text-sm text-forest-500">אין חנויות בסינון הזה.</li>}
          </ul>
        )}
        <p className="p-4 text-xs text-forest-400">בעת שמירת הצעה, הפרמטר מתווסף לקישור אוטומטית רק אם הוא חסר בו. קישורים שכבר מכילים אותו (או קישורי שותפים מקוצרים) לא משתנים. ברירות המחדל של כללי הציות שמרניות ואינן ייעוץ משפטי: יש לאמת אותן מול תנאי כל תוכנית. הסימון "פעילה בחיפוש מאוחד" קובע אילו חנויות יופיעו בחיפוש.</p>
      </AdminCard>
      <HealthPanel />
    </div>
  );
}

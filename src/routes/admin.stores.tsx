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

export const Route = createFileRoute("/admin/stores")({ component: StoresPage });

function StoreRow({ s }: { s: AffiliateSource }) {
  const qc = useQueryClient();
  const [param, setParam] = useState(s.affiliate_param ?? "");
  const [tag, setTag] = useState(s.affiliate_tag ?? "");
  const [api, setApi] = useState(!!s.api_enabled);
  const save = useMutation({
    mutationFn: async () => {
      if (param && !isValidAffiliateParam(param)) throw new Error("שם הפרמטר: אותיות לטיניות, ספרות, נקודה, מקף או קו תחתון (עד 40)");
      if ((param && !tag) || (!param && tag)) throw new Error("יש למלא גם פרמטר וגם ערך, או להשאיר את שניהם ריקים");
      if (tag.length > 120) throw new Error("הערך ארוך מדי");
      const { error } = await supabase.from("affiliate_sources").update({ affiliate_param: param.trim() || null, affiliate_tag: tag.trim() || null, api_enabled: api }).eq("slug", s.slug);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => { toast.success(`${s.display_name} נשמר`); void qc.invalidateQueries({ queryKey: ["affiliate"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "השמירה נכשלה"),
  });
  const example = applyAffiliateTag("https://example.com/item/123", { slug: s.slug, affiliate_param: param, affiliate_tag: tag });
  return (
    <tr className="align-top">
      <td className="px-4 py-3 font-semibold text-forest-800">{s.display_name}<span className="block text-xs text-forest-400" dir="ltr">{s.slug}</span></td>
      <td className="px-4 py-3"><input dir="ltr" aria-label={`פרמטר שותפים ${s.display_name}`} className="input-field" value={param} onChange={(e) => setParam(e.target.value)} placeholder="tag" /></td>
      <td className="px-4 py-3"><input dir="ltr" aria-label={`מזהה שותף ${s.display_name}`} className="input-field" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="mysite-21" /></td>
      <td className="px-4 py-3 text-xs text-forest-500" dir="ltr">{param && tag ? example : "—"}</td>
      <td className="px-4 py-3"><label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={api} onChange={(e) => setApi(e.target.checked)} /> סנכרון API</label></td>
      <td className="px-4 py-3"><button type="button" className="btn-primary text-sm" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending && <Loader2 className="w-4 h-4 animate-spin" />} שמירה</button></td>
    </tr>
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
  return (
    <div className="animate-fade-in space-y-6">
      <AdminHeader title="חנויות ושותפים" subtitle="תג שותפים לכל חנות, סנכרון מחירים ובריאות קישורים" />
      <AdminCard>
        {sources.isPending ? <LoadingState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream-100 text-forest-600"><tr>
                {["חנות", "פרמטר בקישור", "מזהה שותף", "דוגמה", "", ""].map((h, i) => <th key={i} className="px-4 py-3 text-start font-semibold">{h}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-cream-200">{(sources.data ?? []).map((s) => <StoreRow key={s.slug} s={s} />)}</tbody>
            </table>
          </div>
        )}
        <p className="p-4 text-xs text-forest-400">בעת שמירת הצעה, הפרמטר מתווסף לקישור אוטומטית רק אם הוא חסר בו. קישורים שכבר מכילים אותו (או קישורי שותפים מקוצרים) לא משתנים. לחנות AliExpress מומלץ להשאיר ריק, כי הקישור נוצר מה-API.</p>
      </AdminCard>
      <HealthPanel />
    </div>
  );
}

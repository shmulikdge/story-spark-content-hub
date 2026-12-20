import { useRef, useState } from "react";
import { Download, FileUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { csvToRows, exportRows, planImport, templateRows, toCsv, type ImportPlanItem } from "@/lib/catalogIo";
import { applyImportItem } from "@/lib/catalogBulk";
import { fetchAllOffers } from "@/lib/offersApi";
import { useAffiliateSources } from "@/hooks/useAffiliate";
import { isValidAffiliateParam, type Offer } from "@/lib/offers";
import type { Product } from "@/types/product";

const REASON: Record<string, string> = { id: "אותו מזהה", aliexpress_id: "אותו מזהה חנות", affiliate_url: "אותו קישור", title: "אותה כותרת" };

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** ייצוא (גיבוי/תבנית) וייבוא CSV של מוצרים והצעות. הייבוא מציג תצוגה מקדימה: חדש / עדכון / שגיאות. */
export function CatalogCsv({ products }: { products: Product[] }) {
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [plan, setPlan] = useState<ImportPlanItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const dbSources = useAffiliateSources().data ?? [];

  const exportAll = async () => {
    setBusy(true);
    try {
      const offers = await fetchAllOffers();
      const by = new Map<string, Offer[]>();
      for (const o of offers) by.set(o.productId as string, [...(by.get(o.productId as string) ?? []), o]);
      download(`products-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(exportRows(products, by)));
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 5_000_000) return void toast.error("הקובץ גדול מדי (עד 5MB)");
    const { rows, missing } = csvToRows(await f.text());
    if (missing.length) return void toast.error(`חסרות עמודות: ${missing.join(", ")}`);
    if (!rows.length) return void toast.error("הקובץ ריק");
    setPlan(planImport(rows, products));
  };

  const ok = plan?.filter((p) => !p.errors.length) ?? [];
  const apply = async () => {
    const stores = dbSources.filter((s) => s.affiliate_param && s.affiliate_tag && isValidAffiliateParam(s.affiliate_param)).map((s) => ({ slug: s.slug, affiliate_param: s.affiliate_param, affiliate_tag: s.affiliate_tag }));
    setBusy(true);
    let created = 0, updated = 0, failed = 0;
    for (const item of ok) {
      try {
        if ((await applyImportItem(item, stores)) === "created") created++; else updated++;
      } catch { failed++; }
    }
    setBusy(false);
    setPlan(null);
    void qc.invalidateQueries({ queryKey: ["products"] });
    void qc.invalidateQueries({ queryKey: ["offers"] });
    (failed ? toast.error : toast.success)(`נוצרו ${created}, עודכנו ${updated}${failed ? `, נכשלו ${failed}` : ""}`);
  };

  return (
    <section className="rounded-2xl bg-white border border-cream-200 p-4 mb-6 space-y-3">
      <h2 className="font-semibold text-forest-800">ייבוא וייצוא CSV</h2>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void exportAll()} disabled={busy} className="btn-outline text-sm"><Download size={16} aria-hidden /> ייצוא כל המוצרים וההצעות (גיבוי)</button>
        <button type="button" onClick={() => download("products-template.csv", toCsv(templateRows()))} className="btn-outline text-sm"><Download size={16} aria-hidden /> הורדת תבנית</button>
        <button type="button" onClick={() => input.current?.click()} className="btn-primary text-sm"><FileUp size={16} aria-hidden /> העלאת CSV</button>
        <input ref={input} type="file" accept=".csv,text/csv" hidden onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      <p className="text-xs text-forest-400">שורה לכל הצעה. מוצר קיים מזוהה לפי product_id, קישור או כותרת, ורק שדות שמולאו מתעדכנים. אקסל: שמרו כ-CSV UTF-8.</p>
      {plan && (
        <div className="space-y-3" data-testid="csv-preview">
          <p className="text-sm text-forest-700">
            {plan.filter((p) => !p.existing && !p.errors.length).length} חדשים · {plan.filter((p) => p.existing && !p.errors.length).length} עדכונים · {plan.filter((p) => p.errors.length).length} עם שגיאות (ידולגו)
          </p>
          <ul className="max-h-64 overflow-auto text-sm divide-y divide-cream-200 border border-cream-200 rounded-xl">
            {plan.map((p) => (
              <li key={p.key} className="p-2 flex flex-wrap gap-2 items-baseline">
                <span className="font-medium text-forest-800">{p.title || "(ללא כותרת)"}</span>
                {p.errors.length ? <span className="text-error-600 text-xs">{p.errors.join(" · ")}</span>
                  : p.existing ? <span className="text-xs text-warning-700">עדכון של "{p.existing.title}" ({p.reason ? REASON[p.reason] : ""})</span>
                  : <span className="text-xs text-success-700">חדש</span>}
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <button type="button" disabled={busy || !ok.length} onClick={() => void apply()} className="btn-primary text-sm disabled:opacity-60">{busy && <Loader2 className="w-4 h-4 animate-spin" />} אישור וייבוא {ok.length}</button>
            <button type="button" onClick={() => setPlan(null)} className="btn-outline text-sm">ביטול</button>
          </div>
        </div>
      )}
    </section>
  );
}

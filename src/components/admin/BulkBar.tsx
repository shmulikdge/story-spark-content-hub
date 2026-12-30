import { refreshProductDetails } from "@/lib/refreshDetails";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { CATEGORIES } from "@/data/taxonomy";
import { bulkDelete, bulkSetActive, bulkSetCategory } from "@/lib/catalogBulk";
import { supabase } from "@/integrations/supabase/client";
import { ConfirmDialog } from "@/components/admin/ui";
import { useBulkEnrich } from "@/hooks/useBulkEnrich";
import type { Product } from "@/types/product";

/** סרגל פעולות על מוצרים שנבחרו: פרסום/הסתרה, שינוי קטגוריה, סנכרון מחירים ומחיקה. */
export function BulkBar({ ids, onDone, products = [] }: { ids: string[]; onDone: () => void; products?: Product[] }) {
  const qc = useQueryClient();
  const enrich = useBulkEnrich();
  const [busy, setBusy] = useState(false);
  const [cat, setCat] = useState("");
  const [confirm, setConfirm] = useState(false);
  if (!ids.length) return null;

  const run = async (label: string, fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
      toast.success(label);
      await qc.invalidateQueries({ queryKey: ["products"] });
      await qc.invalidateQueries({ queryKey: ["offers"] });
      onDone();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "הפעולה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  const sync = () => run("הסנכרון הופעל", async () => {
    const { data, error } = await supabase.functions.invoke("sync-offers", { body: { productIds: ids } });
    if (error) throw new Error("פונקציית הסנכרון לא זמינה. ודאו שהיא פרוסה");
    const r = data as { updated?: number; failed?: number; skipped?: number } | null;
    toast.message(`עודכנו ${r?.updated ?? 0}, נכשלו ${r?.failed ?? 0}, דולגו ${r?.skipped ?? 0}`);
  });

  const refresh = () => run("הפרטים רועננו", async () => {
    const r = await refreshProductDetails(ids);
    toast.message(`עודכנו ${r.updated}, דולגו ${r.skipped} (רק מוצרי AliExpress עם מזהה)`);
  });

  const enrichSelected = () => void enrich.start(products.filter((p) => ids.includes(p.id)));

  const category = CATEGORIES.find((c) => c.id === cat);
  return (
    <div role="toolbar" aria-label="פעולות על מוצרים שנבחרו" className="sticky top-2 z-20 mb-3 flex flex-wrap items-center gap-2 rounded-2xl bg-forest-800 text-cream-50 p-3 shadow-lg">
      <strong className="text-sm">{ids.length} נבחרו</strong>
      {busy && <Loader2 className="w-4 h-4 animate-spin" />}
      <button disabled={busy} className="btn-outline !text-cream-50 !border-cream-50/40 text-sm" onClick={() => void run("פורסמו", () => bulkSetActive(ids, true))}>פרסום</button>
      <button disabled={busy} className="btn-outline !text-cream-50 !border-cream-50/40 text-sm" onClick={() => void run("הוסתרו (טיוטה)", () => bulkSetActive(ids, false))}>הסתרה</button>
      <select aria-label="קטגוריה חדשה" value={cat} onChange={(e) => setCat(e.target.value)} className="input-field !w-auto text-forest-800 text-sm">
        <option value="">שינוי קטגוריה...</option>
        {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
      </select>
      {category && (
        <button disabled={busy} className="btn-accent text-sm" onClick={() => void run("הקטגוריה עודכנה", () => bulkSetCategory(ids, category.id, category.subcategories[0]?.id ?? ""))}>החלה</button>
      )}
      <button disabled={busy} className="btn-outline !text-cream-50 !border-cream-50/40 text-sm" onClick={() => void sync()}>סנכרון מחירים</button>
      <button disabled={busy} className="btn-outline !text-cream-50 !border-cream-50/40 text-sm" onClick={() => void refresh()}>רענון תמונות ופרטים</button>
      <button disabled={busy || enrich.running} className="btn-outline !text-cream-50 !border-cream-50/40 text-sm" onClick={enrichSelected}>העשר ב-AI</button>
      {enrich.progress && (
        <span role="status" className="flex items-center gap-2 text-sm">
          <progress className="h-2 w-28" max={enrich.progress.total} value={enrich.progress.done} aria-label="התקדמות העשרה" />
          {enrich.progress.done}/{enrich.progress.total}
          <button className="underline" onClick={enrich.cancel}>עצירה</button>
        </span>
      )}
      <button disabled={busy} className="ms-auto rounded-xl bg-error-600 px-3 py-2 text-sm font-semibold" onClick={() => setConfirm(true)}>מחיקה</button>
      <button className="text-sm underline" onClick={onDone}>ביטול בחירה</button>
      {confirm && <ConfirmDialog text={`למחוק ${ids.length} מוצרים? אי אפשר לשחזר.`} onCancel={() => setConfirm(false)} onConfirm={() => { setConfirm(false); void run("נמחקו", () => bulkDelete(ids)); }} />}
    </div>
  );
}

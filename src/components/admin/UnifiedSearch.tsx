import { useMemo, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CATEGORIES, PETS, type PetId } from "@/data/taxonomy";
import { supabase as fn } from "@/integrations/supabase/client";
import { useProducts } from "@/hooks/useProducts";
import { fetchAllOffers, saveOffers } from "@/lib/offersApi";
import { saveProduct } from "@/lib/products";
import { refreshProductDetails } from "@/lib/refreshDetails";
import { applyEnrichment, enrichProduct } from "@/lib/enrichClient";
import { bulkSetActive } from "@/lib/catalogBulk";
import { useAffiliateSources } from "@/hooks/useAffiliate";
import { isValidAffiliateParam, type Offer } from "@/lib/offers";
import { sourceLabel } from "@/lib/sources";
import { SEARCH_STORES, planMerge, resultKey, resultToDraft, resultToOffer, matchResult, type StoreResult, type StoreStatus } from "@/lib/unifiedImport";

const STATUS_TEXT: Record<StoreStatus, string> = { ok: "תקין", not_configured: "לא מוגדר (חסרים סודות)", error: "שגיאה", timeout: "פג הזמן" };
const money = (n: number | null, cur: string) => (n === null ? "—" : new Intl.NumberFormat("he-IL", { style: "currency", currency: /^[A-Z]{3}$/.test(cur) ? cur : "ILS" }).format(n));

/** חיפוש אחד בכל החנויות, תצוגה מאוחדת, וייבוא עם איחוד אוטומטי (מוצר קיים מקבל הצעה חדשה במקום כרטיס כפול). */
export function UnifiedSearch() {
  const qc = useQueryClient();
  const { products: existing } = useProducts({ includeHidden: true });
  const offersQ = useQuery({ queryKey: ["offers", "all"], queryFn: fetchAllOffers });
  const sources = useAffiliateSources().data ?? [];
  const [query, setQuery] = useState("");
  const [stores, setStores] = useState<string[]>([...SEARCH_STORES]);
  const [results, setResults] = useState<StoreResult[]>([]);
  const [statuses, setStatuses] = useState<Record<string, { status: StoreStatus; count: number }>>({});
  const [selected, setSelected] = useState<Record<string, string>>({}); // key -> כותרת (ניתנת לעריכה)
  const [busy, setBusy] = useState<"" | "search" | "import">("");
  const [error, setError] = useState("");
  const [pet, setPet] = useState<PetId>("dogs");
  const [category, setCategory] = useState("accessories");
  const [subcategory, setSubcategory] = useState("");
  const [asDraft, setAsDraft] = useState(true);
  const [aiEnrich, setAiEnrich] = useState(true);

  const offersByProduct = useMemo(() => {
    const m = new Map<string, Offer[]>();
    for (const o of offersQ.data ?? []) m.set(o.productId as string, [...(m.get(o.productId as string) ?? []), o]);
    return m;
  }, [offersQ.data]);
  const cat = CATEGORIES.find((c) => c.id === category);
  const subs = (cat?.subcategories ?? []).filter((s) => s.pets.includes(pet));
  const cats = CATEGORIES.filter((c) => c.subcategories.some((s) => s.pets.includes(pet)));
  const effectiveSub = subs.some((s) => s.id === subcategory) ? subcategory : subs[0]?.id ?? "";

  const search = async () => {
    setBusy("search"); setError(""); setSelected({});
    try {
      const { data, error: err } = await fn.functions.invoke("search-all-stores", { body: { query: query.trim(), stores } });
      if (err) throw new Error("החיפוש נכשל. ודאו שהפונקציה search-all-stores פרוסה ושאתם מחוברים כמנהל");
      const d = data as { results: StoreResult[]; statuses: Record<string, { status: StoreStatus; count: number }> };
      setResults(d.results ?? []);
      setStatuses(d.statuses ?? {});
    } catch (e) {
      setError(e instanceof Error ? e.message : "החיפוש נכשל");
    } finally { setBusy(""); }
  };

  const info = (r: StoreResult) => matchResult(r, existing, offersByProduct);
  const chosen = results.filter((r) => resultKey(r) in selected);
  const plan = planMerge(chosen, existing, offersByProduct);

  const importSelected = async () => {
    const trackers = sources.filter((s) => s.affiliate_param && s.affiliate_tag && isValidAffiliateParam(s.affiliate_param)).map((s) => ({ slug: s.slug, affiliate_param: s.affiliate_param, affiliate_tag: s.affiliate_tag }));
    setBusy("import");
    let created = 0, attached = 0, skipped = 0, failed = 0, enriched = 0, enrichOff = !aiEnrich;
    // תוצאות שיצרו מוצר חדש בהרצה הזו, כדי שתוצאה דומה בחנות אחרת תצורף אליו ולא תיצור כפילות
    const fresh: { product: Parameters<typeof matchResult>[1][number]; offers: Offer[] }[] = [];
    for (const a of plan) {
      try {
        if (a.kind === "skip") { skipped++; continue; }
        const offer = resultToOffer(a.result);
        if (a.kind === "attach") {
          await saveOffers(a.match.product.id, [offer], trackers, false);
          attached++;
          continue;
        }
        const pseudo = fresh.map((f) => f.product);
        const inRun = matchResult(a.result, pseudo, new Map(fresh.map((f) => [f.product.id, f.offers])));
        if (inRun) {
          await saveOffers(inRun.product.id, [offer], trackers, false);
          fresh.find((f) => f.product.id === inRun.product.id)?.offers.push(offer);
          attached++;
          continue;
        }
        let draft = resultToDraft(a.result, { title: selected[resultKey(a.result)] ?? a.result.title, category, subcategory: effectiveSub, pet });
        if (!enrichOff) {
          // העשרה אינה חוסמת: כשל (אין מפתח/מכסה) מכבה אותה להמשך ההרצה, והמוצר נשמר עם התיוג הדטרמיניסטי
          try { draft = applyEnrichment(draft, await enrichProduct({ title: a.result.title, store: a.result.store }), a.result.title); enriched++; } catch { enrichOff = true; }
        }
        const id = await saveProduct(draft);
        await saveOffers(id, [offer], trackers, false);
        if (asDraft) await bulkSetActive([id], false);
        if (a.result.store === "aliexpress") void refreshProductDetails([id]).catch(() => undefined);
        fresh.push({ product: { ...draft, id } as never, offers: [offer] });
        created++;
      } catch { failed++; }
    }
    setBusy(""); setSelected({});
    void qc.invalidateQueries({ queryKey: ["products"] });
    void qc.invalidateQueries({ queryKey: ["offers"] });
    (failed ? toast.error : toast.success)(`חדשים ${created}, צורפו כהצעה ${attached}, דולגו ${skipped}${failed ? `, נכשלו ${failed}` : ""}${aiEnrich ? `, הועשרו ב-AI ${enriched}${enriched < created ? " (השאר: AI לא זמין, תויגו אוטומטית)" : ""}` : ""}`);
  };

  return (
    <section className="rounded-2xl bg-white border border-cream-200 p-4 mb-6 space-y-4" data-testid="unified-search">
      <h2 className="font-semibold text-forest-800 flex items-center gap-2"><Search size={18} aria-hidden /> חיפוש בכל החנויות</h2>
      <form onSubmit={(e) => { e.preventDefault(); if (query.trim().length >= 2 && stores.length) void search(); }} className="flex flex-wrap gap-2 items-center">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="למשל: dog stroller" className="input-field flex-1 min-w-64" aria-label="חיפוש בכל החנויות" />
        <button type="submit" disabled={busy !== "" || query.trim().length < 2 || !stores.length} className="btn-primary text-sm disabled:opacity-60">{busy === "search" && <Loader2 className="w-4 h-4 animate-spin" />} חיפוש</button>
        <fieldset className="flex gap-3 text-sm">
          <legend className="sr-only">חנויות לחיפוש</legend>
          {SEARCH_STORES.map((s) => (
            <label key={s} className="flex items-center gap-1"><input type="checkbox" checked={stores.includes(s)} onChange={(e) => setStores(e.target.checked ? [...stores, s] : stores.filter((x) => x !== s))} />{sourceLabel(s)}</label>
          ))}
        </fieldset>
      </form>
      {error && <p role="alert" className="text-sm text-error-600 font-semibold">{error}</p>}
      {Object.keys(statuses).length > 0 && (
        <ul className="flex flex-wrap gap-2 text-xs" aria-label="סטטוס חנויות">
          {Object.entries(statuses).map(([s, v]) => (
            <li key={s} className={`rounded-full px-3 py-1 ${v.status === "ok" ? "bg-success-100 text-success-700" : v.status === "not_configured" ? "bg-cream-200 text-forest-600" : "bg-error-100 text-error-700"}`}>
              {sourceLabel(s)}: {STATUS_TEXT[v.status]}{v.status === "ok" ? ` (${v.count})` : ""}
            </li>
          ))}
        </ul>
      )}

      {results.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2 items-center text-sm">
            <span className="text-forest-500">מוצרים חדשים ייווצרו ב:</span>
            <select aria-label="חיה" value={pet} onChange={(e) => { const p = e.target.value as PetId; setPet(p); const c = CATEGORIES.find((x) => x.subcategories.some((s) => s.pets.includes(p))); setCategory(c?.id ?? ""); setSubcategory(""); }} className="input-field w-auto">
              {PETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <select aria-label="קטגוריה" value={category} onChange={(e) => { setCategory(e.target.value); setSubcategory(""); }} className="input-field w-auto">
              {cats.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
            <select aria-label="תת-קטגוריה" value={effectiveSub} onChange={(e) => setSubcategory(e.target.value)} className="input-field w-auto">
              {subs.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <button type="button" className="btn-outline text-sm" onClick={() => setSelected(Object.fromEntries(results.map((r) => [resultKey(r), selected[resultKey(r)] ?? r.title])))}>בחירת הכל</button>
            <button type="button" className="btn-outline text-sm" onClick={() => setSelected({})}>ניקוי בחירה</button>
            <label className="flex items-center gap-1.5 text-forest-700"><input type="checkbox" checked={aiEnrich} onChange={(e) => setAiEnrich(e.target.checked)} /> העשרה ב-AI (כותרת בעברית, קטגוריה, מפרט)</label>
            <label className="flex items-center gap-1.5 text-forest-700"><input type="checkbox" checked={asDraft} onChange={(e) => setAsDraft(e.target.checked)} /> ייבא כטיוטה (לפרסם אחרי בדיקה)</label>
            <button type="button" disabled={!chosen.length || busy !== ""} onClick={() => void importSelected()} className="btn-primary text-sm disabled:opacity-60 ms-auto">
              {busy === "import" && <Loader2 className="w-4 h-4 animate-spin" />} ייבא ואיחד נבחרים {chosen.length ? `(${chosen.length})` : ""}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-cream-100 text-forest-600"><tr>
                <th className="p-2 w-8"><span className="sr-only">בחירה</span></th>
                {["", "מוצר", "חנות", "מחיר", "עמלה", "מלאי", "סטטוס איחוד"].map((h, i) => <th key={i} scope="col" className="p-2 text-start font-semibold">{h}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-cream-200">
                {results.map((r) => {
                  const k = resultKey(r);
                  const m = info(r);
                  return (
                    <tr key={k} className="align-middle">
                      <td className="p-2"><input type="checkbox" aria-label={`בחירת ${r.title}`} checked={k in selected} onChange={() => setSelected((s) => { const n = { ...s }; if (k in n) delete n[k]; else n[k] = r.title; return n; })} /></td>
                      <td className="p-2">{r.image_url && <img src={r.image_url} alt="" loading="lazy" width={48} height={48} className="w-12 h-12 rounded object-cover" />}</td>
                      <td className="p-2 min-w-64">
                        {k in selected && !m ? <input className="input-field" value={selected[k]} onChange={(e) => setSelected((s) => ({ ...s, [k]: e.target.value }))} aria-label="כותרת המוצר" /> : <span className="line-clamp-2">{r.title}</span>}
                      </td>
                      <td className="p-2"><span className="rounded-full bg-cream-200 px-2 py-0.5 text-xs">{sourceLabel(r.store)}</span></td>
                      <td className="p-2 whitespace-nowrap">{money(r.price, r.currency)}{r.original_price && <span className="ms-1 text-forest-400 line-through">{money(r.original_price, r.currency)}</span>}</td>
                      <td className="p-2">{r.commission_rate !== null ? `${r.commission_rate}%` : "—"}</td>
                      <td className="p-2">{r.in_stock ? "במלאי" : "אזל"}</td>
                      <td className="p-2 text-xs">
                        {m ? (m.reason === "external_id" && m.offerExists ? <span className="text-forest-500">כבר קיים: {m.product.title.slice(0, 30)}</span> : <span className="text-warning-700">יצורף כהצעה ל: {m.product.title.slice(0, 30)}</span>) : <span className="text-success-700">מוצר חדש</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-forest-400">מוצרים חדשים נוצרים עם קישור השותפים שלכם (נוסף אוטומטית לפי הגדרות החנות) ואפשר לפרסם אותם יחד מסרגל הפעולות. מחיר בדולרים לא יוצג באתר (בדוק בחנות), עד שתזינו מחיר בשקלים בעורך ההצעות. הקישורים הם קישורי שותפים כפי שהחנות החזירה.</p>
        </>
      )}
    </section>
  );
}

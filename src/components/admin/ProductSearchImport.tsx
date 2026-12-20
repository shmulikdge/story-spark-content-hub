import { useMemo, useState } from "react";
import { Check, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { CATEGORIES, PETS, type PetId } from "@/data/taxonomy";
import { searchAliExpress } from "@/lib/aliexpress";
import { formatPrice } from "@/lib/format";
import { useProductMutations, useProducts } from "@/hooks/useProducts";
import { findDuplicate } from "@/lib/catalogIo";
import { saveOffers } from "@/lib/offersApi";
import type { Product, ProductDraft } from "@/types/product";

/** חיפוש ב-AliExpress, סימון המוצרים המתאימים וייבוא שלהם בלחיצה אחת לקטגוריה שנבחרה. */
export function ProductSearchImport() {
  const { products: existing } = useProducts({ includeHidden: true });
  const { save } = useProductMutations();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [raw, setRaw] = useState(false);
  const [results, setResults] = useState<Product[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Record<string, string>>({}); // id -> כותרת בעברית (ניתנת לעריכה)
  const [pet, setPet] = useState<PetId>("fish");
  const [category, setCategory] = useState("food");
  const [subcategory, setSubcategory] = useState("food");
  const [importing, setImporting] = useState(false);

  const known = useMemo(() => new Set(existing.map((p) => p.aliexpressProductId).filter(Boolean)), [existing]);
  const cat = CATEGORIES.find((c) => c.id === category);
  const subs = (cat?.subcategories ?? []).filter((s) => s.pets.includes(pet));
  const cats = CATEGORIES.filter((c) => c.subcategories.some((s) => s.pets.includes(pet)));

  const run = async (nextPage: number, append: boolean) => {
    setSearching(true);
    setError("");
    try {
      const r = await searchAliExpress(query, nextPage, { raw });
      setResults((prev) => (append ? [...prev, ...r.products] : r.products));
      setHasMore(r.hasMore);
      setPage(nextPage);
    } catch (e) {
      setError(e instanceof Error ? e.message : "החיפוש נכשל");
    } finally {
      setSearching(false);
    }
  };

  const toggle = (p: Product) =>
    setSelected((s) => {
      const next = { ...s };
      if (p.id in next) delete next[p.id];
      else next[p.id] = p.title;
      return next;
    });

  const importSelected = async () => {
    const chosen = results.filter((p) => p.id in selected && !known.has(p.aliexpressProductId) && !findDuplicate({ externalId: p.aliexpressProductId, affiliateUrl: p.affiliateLink, title: selected[p.id] }, existing));
    if (!chosen.length) return;
    setImporting(true);
    let ok = 0;
    for (const p of chosen) {
      const draft: ProductDraft = {
        aliexpressProductId: p.aliexpressProductId,
        title: selected[p.id].trim() || p.title,
        originalTitle: p.title,
        description: "",
        price: p.price,
        originalPrice: p.originalPrice,
        imageUrl: p.imageUrl,
        affiliateLink: p.affiliateLink,
        rating: p.rating,
        category,
        subcategory,
        petTypes: [pet],
        colors: p.colors,
        shapes: p.shapes,
        materials: p.materials,
        source: "aliexpress",
        sourceLabel: null,
      };
      try {
        const id = await save.mutateAsync(draft);
        // הצעת AliExpress עם סנכרון API, כדי שהמחיר יתעדכן אוטומטית ויוצג עם חותמת זמן
        await saveOffers(id, [{ store: "aliexpress", externalProductId: p.aliexpressProductId, affiliateUrl: p.affiliateLink, price: p.price, currency: "ILS", originalPrice: p.originalPrice, inStock: true, priceSource: "api_sync", lastSyncedAt: new Date().toISOString() }], [], false).catch(() => undefined);
        ok++;
      } catch { /* ממשיכים לשאר */ }
    }
    setImporting(false);
    setSelected({});
    if (ok === chosen.length) toast.success(`יובאו ${ok} מוצרים`);
    else toast.error(`יובאו ${ok} מתוך ${chosen.length}. נסו שוב על השאר`);
  };

  const count = Object.keys(selected).filter((id) => !known.has(results.find((p) => p.id === id)?.aliexpressProductId ?? null)).length;

  return (
    <section className="rounded-2xl bg-white border border-cream-200 p-4 mb-6 space-y-4">
      <h2 className="font-semibold text-forest-800 flex items-center gap-2"><Search size={18} aria-hidden /> חיפוש ובחירת מוצרים לייבוא</h2>
      <form onSubmit={(e) => { e.preventDefault(); if (query.trim().length >= 2) void run(1, false); }} className="flex flex-wrap gap-2">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="למשל: אוכל לדגים, fish food flakes" className="input-field flex-1 min-w-64" aria-label="חיפוש ב-AliExpress" />
        <button type="submit" disabled={searching || query.trim().length < 2} className="btn-primary text-sm disabled:opacity-60">
          {searching && <Loader2 className="w-4 h-4 animate-spin" />} חיפוש
        </button>
        <label className="flex items-center gap-2 text-xs text-forest-500">
          <input type="checkbox" checked={raw} onChange={(e) => setRaw(e.target.checked)} /> ללא סינון רלוונטיות
        </label>
      </form>
      {error && <p role="alert" className="text-sm text-error-600 font-semibold">{error}</p>}

      <div className="flex flex-wrap gap-2 items-center text-sm">
        <span className="text-forest-500">ייבוא אל:</span>
        <select aria-label="חיה" value={pet} onChange={(e) => {
          const p = e.target.value as PetId;
          setPet(p);
          const c = CATEGORIES.find((x) => x.subcategories.some((s) => s.pets.includes(p)));
          setCategory(c?.id ?? ""); setSubcategory(c?.subcategories.find((s) => s.pets.includes(p))?.id ?? "");
        }} className="input-field w-auto">
          {PETS.map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.label}</option>)}
        </select>
        <select aria-label="קטגוריה" value={category} onChange={(e) => {
          setCategory(e.target.value);
          setSubcategory(CATEGORIES.find((c) => c.id === e.target.value)?.subcategories.find((s) => s.pets.includes(pet))?.id ?? "");
        }} className="input-field w-auto">
          {cats.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <select aria-label="תת-קטגוריה" value={subcategory} onChange={(e) => setSubcategory(e.target.value)} className="input-field w-auto">
          {subs.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <button
          type="button"
          disabled={!results.length}
          onClick={() => setSelected(Object.fromEntries(results.filter((p) => !known.has(p.aliexpressProductId)).map((p) => [p.id, selected[p.id] ?? p.title])))}
          className="btn-outline text-sm disabled:opacity-60"
        >
          בחירת הכל
        </button>
        <button type="button" onClick={importSelected} disabled={!count || importing} className="btn-primary text-sm disabled:opacity-60 ms-auto">
          {importing && <Loader2 className="w-4 h-4 animate-spin" />} ייבוא {count ? `${count} נבחרים` : "נבחרים"}
        </button>
      </div>

      {results.length > 0 && (
        <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {results.map((p) => {
            const isKnown = known.has(p.aliexpressProductId);
            const on = p.id in selected;
            return (
              <li key={p.id} className={`rounded-xl border p-2 text-sm ${on ? "border-forest-500 bg-forest-50" : "border-cream-200"} ${isKnown ? "opacity-50" : ""}`}>
                <button type="button" disabled={isKnown} onClick={() => toggle(p)} className="block w-full text-start" aria-pressed={on}>
                  <div className="relative aspect-square overflow-hidden rounded-lg bg-cream-100">
                    <img src={p.imageUrl} alt="" loading="lazy" className="w-full h-full object-cover" />
                    {(on || isKnown) && <span className="absolute top-1 start-1 rounded-full bg-forest-700 text-white text-xs px-2 py-0.5 flex items-center gap-1"><Check size={12} /> {isKnown ? "קיים באתר" : "נבחר"}</span>}
                  </div>
                  <p dir="auto" className="mt-2 line-clamp-2 text-xs text-forest-600">{p.title}</p>
                  <p className="font-semibold text-forest-800">{p.price != null ? formatPrice(p.price) : ""} {p.rating ? `· ★ ${p.rating}` : ""}</p>
                </button>
                {on && (
                  <input value={selected[p.id]} onChange={(e) => setSelected((s) => ({ ...s, [p.id]: e.target.value }))} className="input-field mt-2 text-xs" aria-label="כותרת באתר (אפשר לתרגם לעברית)" placeholder="כותרת באתר" />
                )}
              </li>
            );
          })}
        </ul>
      )}
      {hasMore && <button type="button" disabled={searching} onClick={() => void run(page + 1, true)} className="btn-outline text-sm">טעינת עוד תוצאות</button>}
      <p className="text-xs text-forest-400">מוצרים שכבר באתר מסומנים ולא ניתן לייבא אותם שוב. הכותרת של המוצר שנבחר ניתנת לעריכה לפני הייבוא (תרגום לעברית).</p>
    </section>
  );
}

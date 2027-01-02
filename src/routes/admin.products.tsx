import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CatalogTools } from "@/components/admin/CatalogTools";
import { UnifiedSearch } from "@/components/admin/UnifiedSearch";
import { ProductSearchImport } from "@/components/admin/ProductSearchImport";
import { ImportPanel } from "@/components/admin/ImportPanel";
import { emptyProduct, ProductForm } from "@/components/admin/ProductForm";
import { AddButton, AdminCard, AdminHeader, ConfirmDialog, EmptyState, LoadingState, RowActions } from "@/components/admin/ui";
import { CATEGORIES, getCategory, getSubcategory } from "@/data/taxonomy";
import { activeSources, sourceLabel } from "@/lib/sources";
import { useProductMutations, useProducts } from "@/hooks/useProducts";
import { formatPrice } from "@/lib/format";
import type { Product, ProductDraft } from "@/types/product";
import { useQueryClient } from "@tanstack/react-query";
import { CatalogMaintenance } from "@/components/admin/CatalogMaintenance";
import { CatalogCsv } from "@/components/admin/CatalogCsv";
import { BulkBar } from "@/components/admin/BulkBar";
import { BulkEnrichAll } from "@/components/admin/BulkEnrichAll";
import { saveOffers } from "@/lib/offersApi";
import type { Offer, StoreAffiliateSettings } from "@/lib/offers";

export const Route = createFileRoute("/admin/products")({
  validateSearch: (s: Record<string, unknown>): { store?: string } => ({ store: typeof s.store === "string" && /^[a-z0-9-]{1,40}$/.test(s.store) ? s.store : undefined }),
  component: AdminProducts,
});

function AdminProducts() {
  const { products, isLoading } = useProducts({ includeHidden: true });
  const { save, remove } = useProductMutations();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const initialStore = Route.useSearch().store;
  const [sourceFilter, setSourceFilter] = useState(initialStore ?? "");
  const sources = useMemo(() => activeSources(products), [products]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter && p.category !== categoryFilter) return false;
      if (sourceFilter && p.source !== sourceFilter) return false;
      return !q || `${p.title} ${p.originalTitle ?? ""} ${p.aliexpressProductId ?? ""}`.toLowerCase().includes(q);
    });
  }, [products, query, categoryFilter, sourceFilter]);

  const onSave = async (d: ProductDraft, offers?: Offer[], stores: StoreAffiliateSettings[] = []) => {
    try {
      const id = await save.mutateAsync(d);
      if (offers) await saveOffers(d.id ?? id, offers, stores);
      void queryClient.invalidateQueries({ queryKey: ["offers"] });
      toast.success("המוצר נשמר");
      setDraft(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "השמירה נכשלה");
    }
  };

  const onDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success("המוצר נמחק");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "המחיקה נכשלה");
    }
    setToDelete(null);
  };

  return (
    <div className="animate-fade-in">
      <AdminHeader
        title="ניהול מוצרים"
        subtitle={`${products.filter((p) => p.isActive).length} מוצרים פעילים${products.some((p) => !p.isActive) ? `, ${products.filter((p) => !p.isActive).length} מוסתרים` : ""}`}
        action={<AddButton label="הוספה ידנית" onClick={() => setDraft(emptyProduct())} />}
      />
      <UnifiedSearch />
      <details className="mb-6">
        <summary className="cursor-pointer text-sm font-semibold text-forest-700">חיפוש AliExpress מתקדם (תרגום לעברית וסינון רלוונטיות)</summary>
        <div className="mt-3"><ProductSearchImport /></div>
      </details>
      <ImportPanel onImported={setDraft} />
      <CatalogMaintenance />
      <CatalogTools />
      <CatalogCsv products={products} />

      <div className="flex flex-wrap gap-3 mb-4">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="חיפוש לפי שם או מזהה..."
          aria-label="חיפוש מוצרים"
          className="input-field max-w-md"
        />
        <select aria-label="סינון לפי קטגוריה" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input-field !w-auto">
          <option value="">כל הקטגוריות</option>
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </select>
        <select aria-label="סינון לפי חנות" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className="input-field !w-auto">
          <option value="">כל החנויות</option>
          {sources.map((s) => <option key={s.slug} value={s.slug}>{s.label} ({s.count})</option>)}
        </select>
      </div>

      <BulkEnrichAll products={products} />
      <BulkBar ids={[...picked]} products={products} onDone={() => setPicked(new Set())} />
      <AdminCard>
        {isLoading ? (
          <LoadingState />
        ) : !shown.length ? (
          <EmptyState text="לא נמצאו מוצרים." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-cream-100 text-forest-600">
                <tr>
                  <th className="px-4 py-3 w-8">
                    <input type="checkbox" aria-label="בחירת כל המוצרים המוצגים" checked={shown.length > 0 && shown.every((p) => picked.has(p.id))} onChange={(e) => setPicked(e.target.checked ? new Set(shown.map((p) => p.id)) : new Set())} />
                  </th>
                  <th className="px-4 py-3 font-semibold text-start">מוצר</th>
                  <th className="px-4 py-3 font-semibold text-start">קטגוריה</th>
                  <th className="px-4 py-3 font-semibold text-start">מחיר</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {shown.map((p) => (
                  <tr key={p.id} className="hover:bg-cream-50">
                    <td className="px-4 py-3">
                      <input type="checkbox" aria-label={`בחירת ${p.title}`} checked={picked.has(p.id)} onChange={() => setPicked((s) => { const n = new Set(s); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n; })} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" className="w-10 h-10 rounded-lg object-cover" />}
                        <span className="font-medium text-forest-800 line-clamp-2">{p.title}</span>
                        <span className="tag-pill bg-cream-200 text-forest-600 shrink-0" data-testid="source-badge">{sourceLabel(p.source, p.sourceLabel)}</span>
                        {!p.isActive && <span className="tag-pill bg-warning-100 text-warning-700 shrink-0">מוסתר (לא זמין)</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-forest-600">
                      {getCategory(p.category)?.label ?? p.category}
                      <span className="block text-xs text-forest-400">{getSubcategory(p.category, p.subcategory)?.label ?? p.subcategory}</span>
                    </td>
                    <td className="px-4 py-3 text-forest-600">{p.price === null ? "—" : formatPrice(p.price)}</td>
                    <td className="px-4 py-3">
                      <RowActions onEdit={() => setDraft(p)} onDelete={() => setToDelete(p)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {draft && <ProductForm key={draft.id ?? draft.aliexpressProductId ?? "new"} initial={draft} saving={save.isPending} onSave={onSave} onClose={() => setDraft(null)} />}
      {toDelete && <ConfirmDialog text={`למחוק את "${toDelete.title}"?`} onCancel={() => setToDelete(null)} onConfirm={onDelete} />}
    </div>
  );
}

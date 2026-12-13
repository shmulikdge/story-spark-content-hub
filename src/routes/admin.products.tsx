import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { CatalogTools } from "@/components/admin/CatalogTools";
import { ProductSearchImport } from "@/components/admin/ProductSearchImport";
import { ImportPanel } from "@/components/admin/ImportPanel";
import { emptyProduct, ProductForm } from "@/components/admin/ProductForm";
import { AddButton, AdminCard, AdminHeader, ConfirmDialog, EmptyState, LoadingState, RowActions } from "@/components/admin/ui";
import { getCategory, getSubcategory } from "@/data/taxonomy";
import { useProductMutations, useProducts } from "@/hooks/useProducts";
import { formatPrice } from "@/lib/format";
import type { Product, ProductDraft } from "@/types/product";

export const Route = createFileRoute("/admin/products")({
  component: AdminProducts,
});

function AdminProducts() {
  const { products, isLoading } = useProducts({ includeHidden: true });
  const { save, remove } = useProductMutations();
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [query, setQuery] = useState("");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? products.filter((p) => `${p.title} ${p.originalTitle ?? ""} ${p.aliexpressProductId ?? ""}`.toLowerCase().includes(q)) : products;
  }, [products, query]);

  const onSave = async (d: ProductDraft) => {
    try {
      await save.mutateAsync(d);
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
      <ProductSearchImport />
      <ImportPanel onImported={setDraft} />
      <CatalogTools />

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="חיפוש לפי שם או מזהה..."
        aria-label="חיפוש מוצרים"
        className="input-field mb-4 max-w-md"
      />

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
                      <div className="flex items-center gap-3">
                        {p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" className="w-10 h-10 rounded-lg object-cover" />}
                        <span className="font-medium text-forest-800 line-clamp-2">{p.title}</span>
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

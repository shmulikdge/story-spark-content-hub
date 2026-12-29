import { Link } from "@tanstack/react-router";
import { useProducts } from "@/hooks/useProducts";
import { ProductCard } from "@/components/site/ProductCard";

/** בלוק "מוצרים מומלצים" לפי מוצרים שהמנהל קישר למאמר, עם קישורים פנימיים לדפי המוצר. */
export function ArticleProducts({ ids }: { ids?: string[] }) {
  const { products } = useProducts();
  const picks = (ids ?? []).map((id) => products.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
  if (!picks.length) return null;
  return (
    <section aria-labelledby="art-prod-h" className="mt-10" data-testid="article-products">
      <h2 id="art-prod-h" className="font-display text-xl font-semibold text-forest-800 mb-3">מוצרים מומלצים</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{picks.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {picks.map((p) => <li key={p.id}><Link to="/product/$productId" params={{ productId: p.id }} className="text-forest-600 underline">{p.title}</Link></li>)}
      </ul>
    </section>
  );
}

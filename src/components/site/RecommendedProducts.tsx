import { Link } from "@tanstack/react-router";
import { useProducts } from "@/hooks/useProducts";
import { recommendCategories, recommendProducts } from "@/lib/related";
import { ProductCard } from "@/components/site/ProductCard";

/** "מוצרים וקטגוריות מומלצים": קישורים פנימיים אוטומטיים ממאמר או שיעור לקטלוג, לפי חיה, קטגוריה ונושא. */
export function RecommendedProducts({ pet, text, shopLinks }: { pet?: string; text: string; shopLinks?: { label: string; pet: string; category: string; sub?: string }[] }) {
  const { products } = useProducts();
  const picks = recommendProducts({ pet, text, shopLinks }, products);
  const cats = recommendCategories({ pet, text, shopLinks });
  if (!picks.length && !cats.length) return null;
  return (
    <section aria-labelledby="rec-h" className="mt-10" data-testid="recommended-products">
      <h2 id="rec-h" className="font-display text-xl font-semibold text-forest-800 mb-3">מוצרים וקטגוריות מומלצים</h2>
      {cats.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {cats.map((c) => (
            <Link key={`${c.category}-${c.sub ?? ""}`} to="/shop" search={{ ...(c.pet ? { pet: c.pet as "dogs" } : {}), category: c.category, ...(c.sub ? { sub: c.sub } : {}) }} className="btn-outline text-sm py-2">{c.label}</Link>
          ))}
        </div>
      )}
      {picks.length > 0 && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {picks.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </section>
  );
}

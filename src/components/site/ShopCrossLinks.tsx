import { Link } from "@tanstack/react-router";
import { usePublicArticles } from "@/hooks/usePublicContent";
import { getCategory } from "@/data/taxonomy";

/** בעמוד חנות: מדריכים מובילים לחיה, ותתי-קטגוריות קשורות באותה קטגוריה. */
export function ShopCrossLinks({ pet, category, sub }: { pet?: string; category?: string; sub?: string }) {
  const { articles } = usePublicArticles();
  const guides = pet ? articles.filter((a) => a.category === pet).slice(0, 3) : [];
  const cat = getCategory(category);
  const siblings = cat ? cat.subcategories.filter((s) => s.id !== sub && (!pet || s.pets.includes(pet as never))).slice(0, 8) : [];
  if (!guides.length && !siblings.length) return null;
  return (
    <section aria-label="קישורים קשורים" className="mt-10 grid gap-6 md:grid-cols-2" data-testid="shop-crosslinks">
      {guides.length > 0 && (
        <div>
          <h2 className="font-display text-lg font-semibold text-forest-800 mb-2">מדריכים מובילים</h2>
          <ul className="space-y-1.5 text-sm">
            {guides.map((a) => <li key={a.id}><Link to="/articles/$articleId" params={{ articleId: a.id }} className="text-forest-700 hover:underline">{a.titleHe}</Link></li>)}
          </ul>
        </div>
      )}
      {siblings.length > 0 && cat && (
        <div>
          <h2 className="font-display text-lg font-semibold text-forest-800 mb-2">עוד ב{cat.label}</h2>
          <div className="flex flex-wrap gap-2">
            {siblings.map((s) => <Link key={s.id} to="/shop" search={{ ...(pet ? { pet: pet as "dogs" } : {}), category: cat.id, sub: s.id }} className="btn-outline text-sm py-1.5">{s.label}</Link>)}
          </div>
        </div>
      )}
    </section>
  );
}

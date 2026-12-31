import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { GrowthShell } from "@/components/site/GrowthShell";
import { ProductGrid } from "@/components/site/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import { BEST_COPY, type BestOf } from "@/data/bestOf";
import { select } from "@/lib/curation";
import type { PageLang } from "@/data/legal";
import type { Product } from "@/types/product";

export const bestProducts = (products: Product[], b: BestOf, limit = 24) => select(products, b.filter).slice(0, limit);

export function BestPage({ lang, best, initialProducts }: { lang: PageLang; best: BestOf; initialProducts?: Product[] }) {
  const c = BEST_COPY[lang];
  const t = best[lang];
  const { products } = useProducts(initialProducts?.length ? { initialData: initialProducts } : {});
  const items = useMemo(() => bestProducts(products, best), [products, best]);
  return (
    <GrowthShell path={`/best/${best.slug}`} lang={lang} title={t.h1} intro={t.intro} wide>
      <section className="max-w-3xl mb-8" aria-labelledby="guide-h">
        <h2 id="guide-h" className="font-display text-xl font-bold text-forest-800">{c.guideTitle}</h2>
        <p className="mt-2 text-forest-700 leading-relaxed">{t.guide}</p>
      </section>
      {items.length === 0 ? <p className="text-forest-600">{c.empty}</p> : (
        <>
          <p className="text-sm text-forest-500 mb-3">{c.count(items.length)}</p>
          <ProductGrid products={items} />
          <p className="mt-4 text-xs text-forest-500">{c.disclosure}</p>
        </>
      )}
      <div className="mt-8 flex flex-wrap gap-4 text-sm font-semibold text-terra-600">
        <Link to="/shop" search={best.filter.pet ? { pet: best.filter.pet } : {}} className="hover:underline">{c.more}</Link>
      </div>
    </GrowthShell>
  );
}

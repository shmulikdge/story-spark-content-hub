import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { GrowthShell } from "@/components/site/GrowthShell";
import { ProductCard } from "@/components/site/ProductCard";
import { useProducts } from "@/hooks/useProducts";
import { BUNDLES, BUNDLES_COPY } from "@/data/bundles";
import { pickForSlots } from "@/lib/curation";
import { fetchAllOffers } from "@/lib/offersApi";
import { shippingLabel } from "@/lib/shippingLabel";
import type { Offer } from "@/lib/offers";
import type { PageLang } from "@/data/legal";
import type { Product } from "@/types/product";

export const MIN_BUNDLE_ITEMS = 2;

export function buildBundles(products: Product[], outOfStock?: ReadonlySet<string>) {
  return BUNDLES.map((b) => ({ bundle: b, items: pickForSlots(products, b.slots, outOfStock) })).filter((x) => x.items.length >= MIN_BUNDLE_ITEMS);
}

export function BundlesPage({ lang, initialProducts }: { lang: PageLang; initialProducts?: Product[] }) {
  const c = BUNDLES_COPY[lang];
  const { products } = useProducts(initialProducts?.length ? { initialData: initialProducts } : {});
  const offersQ = useQuery({ queryKey: ["offers", "all-stock"], queryFn: fetchAllOffers, staleTime: 5 * 60_000 });
  const byProduct = useMemo(() => {
    const m = new Map<string, Offer[]>();
    for (const o of offersQ.data ?? []) if (o.productId) m.set(o.productId, [...(m.get(o.productId) ?? []), o]);
    return m;
  }, [offersQ.data]);
  const out = useMemo(() => new Set([...byProduct].filter(([, os]) => !os.some((o) => o.inStock)).map(([id]) => id)), [byProduct]);
  const bundles = useMemo(() => buildBundles(products, out), [products, out]);

  return (
    <GrowthShell path="/bundles" lang={lang} title={c.title} intro={c.intro} wide>
      {bundles.length === 0 && <p className="text-center text-forest-600">{c.empty}</p>}
      <div className="space-y-12">
        {bundles.map(({ bundle, items }) => {
          const t = bundle[lang];
          return (
            <section key={bundle.slug} aria-labelledby={`b-${bundle.slug}`} data-testid="bundle">
              <h2 id={`b-${bundle.slug}`} className="font-display text-2xl font-bold text-forest-800">{t.title}</h2>
              <p className="text-forest-600 mt-1">{t.blurb} <span className="text-xs text-forest-500">({items.length} {c.items})</span></p>
              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {items.map((p) => {
                  const ship = shippingLabel(byProduct.get(p.id) ?? [], lang);
                  return (
                    <div key={p.id} className="flex flex-col">
                      <ProductCard product={p} />
                      <p className="mt-2 text-xs text-forest-600">{c.shipping}: {ship ?? (lang === "en" ? "Final shipping and delivery time shown at the store checkout" : "משלוח וזמן אספקה סופיים בקופת החנות")}</p>
                    </div>
                  );
                })}
              </div>
              <p className="mt-3 text-sm font-medium text-forest-700">{c.note}</p>
            </section>
          );
        })}
      </div>
    </GrowthShell>
  );
}

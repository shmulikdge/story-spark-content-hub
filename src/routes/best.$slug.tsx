import { createFileRoute, notFound } from "@tanstack/react-router";
import { parseLang } from "@/data/legal";
import { BEST_COPY, bestBySlug } from "@/data/bestOf";
import { growthHead } from "@/lib/growthHead";
import { fetchProducts } from "@/lib/products";
import { BestPage, bestProducts } from "@/pages/BestPage";
import { absUrl } from "@/lib/site";
import type { Product } from "@/types/product";

export const Route = createFileRoute("/best/$slug")({
  validateSearch: (s: Record<string, unknown>): { lang?: "en" } => (parseLang(s["lang"]) === "en" ? { lang: "en" } : {}),
  loader: async ({ params }): Promise<Product[]> => {
    if (!bestBySlug(params.slug)) throw notFound();
    try { return (await fetchProducts()).filter((p) => p.isActive); } catch { return []; }
  },
  head: ({ params, match, loaderData }) => {
    const best = bestBySlug(params.slug);
    const lang = match.search.lang === "en" ? "en" : "he";
    if (!best) return { meta: [{ title: "Not found" }, { name: "robots", content: "noindex" }] };
    const items = loaderData ? bestProducts(loaderData, best) : [];
    const t = best[lang];
    const ld = items.length ? [{
      "@context": "https://schema.org", "@type": "ItemList", name: t.h1,
      itemListElement: items.slice(0, 10).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absUrl(`/product/${p.id}`), name: p.title })),
    }] : [];
    return growthHead({ path: `/best/${best.slug}`, lang, title: t.title, description: t.intro, home: BEST_COPY[lang].home, noindex: items.length === 0, ld, ...(items[0]?.imageUrl ? { image: items[0].imageUrl } : {}) });
  },
  component: Page,
});

function Page() {
  const { slug } = Route.useParams();
  const { lang } = Route.useSearch();
  const best = bestBySlug(slug)!;
  return <BestPage lang={lang === "en" ? "en" : "he"} best={best} initialProducts={Route.useLoaderData()} />;
}

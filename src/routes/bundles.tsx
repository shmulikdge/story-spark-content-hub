import { createFileRoute } from "@tanstack/react-router";
import { parseLang } from "@/data/legal";
import { BUNDLES_COPY } from "@/data/bundles";
import { growthHead } from "@/lib/growthHead";
import { fetchProducts } from "@/lib/products";
import { BundlesPage } from "@/pages/BundlesPage";
import type { Product } from "@/types/product";

export const Route = createFileRoute("/bundles")({
  validateSearch: (s: Record<string, unknown>): { lang?: "en" } => (parseLang(s["lang"]) === "en" ? { lang: "en" } : {}),
  loader: async (): Promise<Product[]> => { try { return (await fetchProducts()).filter((p) => p.isActive); } catch { return []; } },
  head: ({ match }) => {
    const lang = match.search.lang === "en" ? "en" : "he";
    const c = BUNDLES_COPY[lang];
    return growthHead({ path: "/bundles", lang, title: c.title, description: c.intro, home: c.home });
  },
  component: Page,
});

function Page() {
  const { lang } = Route.useSearch();
  return <BundlesPage lang={lang === "en" ? "en" : "he"} initialProducts={Route.useLoaderData()} />;
}

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShopPage } from "@/pages/ShopPage";
import { parseShopSearch } from "@/lib/catalog";
import { shopHead } from "@/lib/seo";
import { fetchProducts } from "@/lib/products";
import type { Product } from "@/types/product";

export const Route = createFileRoute("/shop/")({
  validateSearch: parseShopSearch,
  // נטען בשרת כדי שרשימת המוצרים והקישורים אליהם יהיו ב-HTML הראשוני ולא רק אחרי JavaScript
  loader: async (): Promise<Product[]> => {
    try { return (await fetchProducts()).filter((p) => p.isActive); } catch { return []; }
  },
  head: ({ match }) => shopHead(match.search),
  component: ShopRoute,
});

function ShopRoute() {
  const search = Route.useSearch();
  const initialProducts = Route.useLoaderData();
  const navigate = useNavigate({ from: "/shop/" });
  return (
    <ShopPage
      search={search}
      initialProducts={initialProducts}
      onSearchChange={(next) => void navigate({ search: next, replace: true, resetScroll: false })}
    />
  );
}

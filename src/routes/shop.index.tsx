import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShopPage } from "@/pages/ShopPage";
import { parseShopSearch } from "@/lib/catalog";
import { shopHead } from "@/lib/seo";

export const Route = createFileRoute("/shop/")({
  validateSearch: parseShopSearch,
  head: ({ match }) => shopHead(match.search),
  component: ShopRoute,
});

function ShopRoute() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/shop/" });
  return (
    <ShopPage
      search={search}
      onSearchChange={(next) => void navigate({ search: next, replace: true, resetScroll: false })}
    />
  );
}

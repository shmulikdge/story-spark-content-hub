import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShopPage } from "@/pages/ShopPage";
import { parseShopSearch } from "@/lib/catalog";

export const Route = createFileRoute("/shop/")({
  validateSearch: parseShopSearch,
  head: () => ({
    meta: [
      { title: "חנות — פטבוטיק" },
      { name: "description", content: "מוצרים לכלבים, חתולים, מכרסמים, דגים ותוכים, לפי קטגוריה ומחיר." },
    ],
  }),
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

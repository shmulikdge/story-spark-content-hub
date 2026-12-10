import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShopPage } from "@/pages/ShopPage";
import { parseShopSearch } from "@/lib/catalog";

export const Route = createFileRoute("/shop/")({
  validateSearch: parseShopSearch,
  head: () => ({
    meta: [
      { title: "חנות — פטבוטיק" },
      { name: "description", content: "מוצרים לכלבים, חתולים, מכרסמים, דגים ותוכים, לפי קטגוריה, מחיר, צבע, צורה וחומר." },
      { property: "og:title", content: "חנות — פטבוטיק" },
      { property: "og:description", content: "מוצרים לחיות מחמד לפי קטגוריה, מחיר, צבע, צורה וחומר." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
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

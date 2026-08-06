import { createFileRoute } from "@tanstack/react-router";
import { ShopPage } from "@/pages/ShopPage";
import { useProducts } from "@/hooks/useProducts";
import { useSiteNav } from "@/lib/site-nav";
import type { CategoryId } from "@/types";

export const Route = createFileRoute("/shop/$category")({
  head: ({ params }) => ({
    meta: [
      { title: `חנות ${params.category} — פטבוטיק` },
      { name: "description", content: "מוצרים נבחרים בקטגוריה, עם סינון לפי מחיר, צבע ודירוג." },
      { property: "og:title", content: `חנות ${params.category} — פטבוטיק` },
      {
        property: "og:description",
        content: "מוצרים נבחרים בקטגוריה, עם סינון לפי מחיר, צבע ודירוג.",
      },
    ],
  }),
  component: ShopCategory,
});

function ShopCategory() {
  const { category } = Route.useParams();
  const { products } = useProducts();
  const { onViewProduct } = useSiteNav();
  return (
    <ShopPage
      category={category as CategoryId}
      onViewProduct={onViewProduct}
      products={products}
    />
  );
}

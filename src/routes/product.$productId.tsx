import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ProductDetailPage } from "@/pages/ProductDetailPage";
import { useProducts } from "@/hooks/useProducts";
import { useSiteNav } from "@/lib/site-nav";

export const Route = createFileRoute("/product/$productId")({
  head: () => ({
    meta: [
      { title: "פרטי מוצר — פטבוטיק" },
      { name: "description", content: "מפרט מלא, דירוגים והמלצות למוצר הנבחר." },
      { property: "og:title", content: "פרטי מוצר — פטבוטיק" },
      { property: "og:description", content: "מפרט מלא, דירוגים והמלצות למוצר הנבחר." },
    ],
  }),
  component: ProductRoute,
});

function ProductRoute() {
  const { productId } = Route.useParams();
  const navigate = useNavigate();
  const { products } = useProducts();
  const { onViewProduct } = useSiteNav();
  const product = products.find((p) => p.id === productId);

  if (!product) {
    return (
      <div className="pt-32 pb-20 text-center text-forest-600">
        <p>המוצר לא נמצא.</p>
      </div>
    );
  }

  return (
    <ProductDetailPage
      product={product}
      onBack={() => void navigate({ to: "/shop/$category", params: { category: product.category } })}
      onViewProduct={onViewProduct}
    />
  );
}

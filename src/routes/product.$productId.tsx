import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { ProductDetailPage } from "@/pages/ProductDetailPage";
import { useProducts } from "@/hooks/useProducts";

export const Route = createFileRoute("/product/$productId")({
  head: () => ({ meta: [{ title: "פרטי מוצר — פטבוטיק" }] }),
  component: ProductRoute,
});

function ProductRoute() {
  const { productId } = Route.useParams();
  const { products, isLoading, isError } = useProducts();
  const product = products.find((p) => p.id === productId);

  if (!product) {
    return (
      <div className="pt-32 pb-20 text-center text-forest-600 space-y-4">
        {isLoading ? (
          <Loader2 className="animate-spin mx-auto" aria-label="טוען" />
        ) : (
          <>
            <p>{isError ? "לא הצלחנו לטעון את המוצר." : "המוצר לא נמצא."}</p>
            <Link to="/shop" search={{}} className="btn-primary">לחנות</Link>
          </>
        )}
      </div>
    );
  }

  const related = products
    .filter((p) => p.id !== product.id && p.category === product.category && p.subcategory === product.subcategory)
    .slice(0, 4);

  return <ProductDetailPage product={product} related={related} />;
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { ProductDetailPage } from "@/pages/ProductDetailPage";
import { useProducts } from "@/hooks/useProducts";
import { useAliExpressProduct } from "@/hooks/useAliExpress";

export const Route = createFileRoute("/product/$productId")({
  head: () => ({ meta: [
    { title: "פרטי מוצר — פטבוטיק" },
    { name: "description", content: "פרטי מוצר לחיות מחמד וקישור רכישה ב-AliExpress." },
    { property: "og:title", content: "פרטי מוצר — פטבוטיק" },
    { property: "og:description", content: "פרטי מוצר לחיות מחמד וקישור רכישה ב-AliExpress." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ProductRoute,
});

function ProductRoute() {
  const { productId } = Route.useParams();
  const catalog = useProducts();
  const live = useAliExpressProduct(productId);
  const isLive = /^ae-\d{8,20}$/.test(productId);
  const { products } = catalog;
  const isLoading = isLive ? live.isPending : catalog.isLoading;
  const isError = isLive ? live.isError : catalog.isError;
  const product = isLive ? live.data : products.find((p) => p.id === productId);

  if (!product) {
    return (
      <div className="pt-32 pb-20 text-center text-forest-600 space-y-4">
        {isLoading ? (
          <Loader2 className="animate-spin mx-auto" aria-label="טוען" />
        ) : (
          <>
            <p role={isError ? "alert" : undefined}>{isError ? (isLive ? live.error?.message : "לא הצלחנו לטעון את המוצר.") : "המוצר לא נמצא."}</p>
            {isLive && isError && <button className="btn-outline" onClick={() => void live.refetch()}>ניסיון נוסף</button>}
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

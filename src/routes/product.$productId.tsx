import { createFileRoute, Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { ProductDetailPage } from "@/pages/ProductDetailPage";
import { useProducts } from "@/hooks/useProducts";
import { supabase } from "@/integrations/supabase/client";
import { productHead, type ProductSeo } from "@/lib/seo";
import { fetchOffers } from "@/lib/offersApi";
import { applyOfferCompliance, type StoreRule } from "@/lib/compliance";
import { useAliExpressProduct } from "@/hooks/useAliExpress";

export const Route = createFileRoute("/product/$productId")({
  // נטען בשרת כדי שגוגל יקבל כותרת ותיאור של המוצר עצמו. מוצרי AliExpress "חיים" (ae-...) נטענים בדפדפן בלבד.
  loader: async ({ params }): Promise<ProductSeo | null> => {
    if (/^ae-/.test(params.productId) || !/^[0-9a-f-]{36}$/i.test(params.productId)) return null;
    try {
      const { data } = await supabase
        .from("products")
        .select("id,title,description,image_url,price,rating,category")
        .eq("id", params.productId)
        .maybeSingle();
      if (!data) return null;
      // שדות עריכה והצעות נטענים בנפרד, כדי שהדף ימשיך לעבוד גם לפני שהמיגרציה רצה
      const [extra, rawOffers, rulesRes] = await Promise.all([
        supabase.from("products").select("seo_title,seo_description").eq("id", params.productId).maybeSingle().then((r) => r, () => ({ data: null })),
        fetchOffers(params.productId),
        supabase.from("store_compliance_rules" as never).select("slug,allow_static_price,image_policy,link_rel").then((r) => r, () => ({ data: null })),
      ]);
      const rules = Object.fromEntries((((rulesRes as { data: unknown }).data ?? []) as StoreRule[]).map((r) => [r.slug, r]));
      const offers = applyOfferCompliance(rawOffers, rules);
      const ex = (extra.data ?? {}) as { seo_title?: string | null; seo_description?: string | null };
      return {
        offers,
        seoTitle: ex.seo_title ?? undefined,
        seoDescription: ex.seo_description ?? undefined,
        id: data.id,
        title: data.title,
        description: data.description ?? "",
        imageUrl: data.image_url ?? "",
        price: data.price === null ? null : Number(data.price),
        rating: data.rating === null ? null : Number(data.rating),
        category: (data as { category?: string }).category,
      };
    } catch {
      return null;
    }
  },
  head: ({ loaderData }) => productHead(loaderData),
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

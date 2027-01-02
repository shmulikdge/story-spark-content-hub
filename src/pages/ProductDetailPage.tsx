import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, Star } from "lucide-react";
import { ProductGrid } from "@/components/site/ProductCard";
import { ProductGallery } from "@/components/site/ProductGallery";
import { ProductFacts } from "@/components/site/ProductFacts";
import { ProductPurchase, type PurchasePreview } from "@/components/site/ProductPurchase";
import { BuyerClarity } from "@/components/site/BuyerClarity";
import { ProductTabs } from "@/components/site/ProductTabs";
import { useOffers } from "@/hooks/useOffers";
import { offersOrFallback, sortOffers } from "@/lib/offers";
import { getCategory, getSubcategory } from "@/data/taxonomy";
import { AffiliateDisclosure } from "@/components/site/AffiliateDisclosure";
import { sourceLabel } from "@/lib/sources";
import { OffersTable } from "@/components/site/OffersTable";
import { ReportProduct } from "@/components/site/ReportProduct";
import { usePublicArticles } from "@/hooks/usePublicContent";
import { relatedArticles, relatedCourses } from "@/lib/related";
import { usePublicVideos } from "@/hooks/usePublicContent";
import type { Product } from "@/types/product";

export function ProductDetailPage({ product, related }: { product: Product; related: Product[] }) {
  const category = getCategory(product.category);
  const sub = getSubcategory(product.category, product.subcategory);
  const guides = relatedArticles(product, usePublicArticles().articles);
  const lessons = relatedCourses(product, usePublicVideos().videos);
  const [preview, setPreview] = useState<PurchasePreview>({ price: product.price });
  const offerRows = sortOffers(offersOrFallback(useOffers(product.id).data ?? [], product));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-20 lg:pt-28 pb-10">
      <nav aria-label="מיקום באתר" className="flex flex-wrap items-center gap-1 text-sm text-forest-500 mb-5">
        <Link to="/" className="hover:text-forest-800">בית</Link>
        <ChevronLeft size={14} aria-hidden />
        <Link to="/shop" search={{}} className="hover:text-forest-800">חנות</Link>
        {category && (
          <>
            <ChevronLeft size={14} aria-hidden />
            <Link to="/shop" search={{ category: category.id }} className="hover:text-forest-800">
              {category.label}
            </Link>
          </>
        )}
        {category && sub && (
          <>
            <ChevronLeft size={14} aria-hidden />
            <Link to="/shop" search={{ category: category.id, sub: sub.id }} className="hover:text-forest-800">
              {sub.label}
            </Link>
          </>
        )}
      </nav>

      <div className="grid md:grid-cols-2 gap-8">
        <ProductGallery product={product} selectedUrl={preview.imageUrl} />

        <div className="space-y-5">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-forest-800">{product.title}</h1>
          {product.rating !== null && (
            <p className="flex items-center gap-1 text-forest-600">
              <Star size={18} className="fill-warning-500 text-warning-500" aria-hidden />
              {product.rating.toFixed(1)}
            </p>
          )}
          {product.summaryHe && <p className="text-forest-600 leading-relaxed">{product.summaryHe}</p>}
          <ProductPurchase product={product} onPreview={setPreview} />
          <BuyerClarity product={product} price={preview.price} />
          <ProductFacts product={product} />
          <ReportProduct productId={product.id} store={product.source} />
        </div>
      </div>

      <OffersTable product={product} />

      <ProductTabs product={product} offers={offerRows} />

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="font-display text-xl font-semibold text-forest-800 mb-5">מוצרים דומים</h2>
          <ProductGrid products={related} />
        </section>
      )}

      {(guides.length > 0 || lessons.length > 0) && (
        <section className="mt-12" data-testid="related-guides">
          <h2 className="font-display text-xl font-semibold text-forest-800 mb-3">מדריכים ושיעורים קשורים</h2>
          <ul className="grid gap-3 sm:grid-cols-3">
            {lessons.map((c) => (
              <li key={c.id} className="rounded-2xl border border-cream-200 bg-white p-4">
                <span className="text-xs text-forest-400">שיעור באקדמיה</span>
                <Link to="/academy/$slug" params={{ slug: c.slug }} className="block font-semibold text-forest-800 hover:underline">{c.titleHe}</Link>
                <p className="mt-1 text-xs text-forest-500 line-clamp-2">{c.descriptionHe}</p>
              </li>
            ))}
            {guides.map((a) => (
              <li key={a.id} className="rounded-2xl border border-cream-200 bg-white p-4">
                <Link to="/articles/$articleId" params={{ articleId: a.id }} className="font-semibold text-forest-800 hover:underline">{a.titleHe}</Link>
                <p className="mt-1 text-xs text-forest-500 line-clamp-2">{a.excerptHe}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AffiliateDisclosure className="mt-10" />
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { ChevronLeft, Star } from "lucide-react";
import { BuyButton, PriceTag, ProductGrid } from "@/components/site/ProductCard";
import { COLORS, getCategory, getSubcategory } from "@/data/taxonomy";
import { AffiliateDisclosure } from "@/components/site/AffiliateDisclosure";
import { ProductImage } from "@/components/site/ProductImage";
import { sourceLabel } from "@/lib/sources";
import { OffersTable } from "@/components/site/OffersTable";
import { usePublicArticles } from "@/hooks/usePublicContent";
import { relatedArticles, relatedCourses } from "@/lib/related";
import { usePublicVideos } from "@/hooks/usePublicContent";
import type { Product } from "@/types/product";

export function ProductDetailPage({ product, related }: { product: Product; related: Product[] }) {
  const category = getCategory(product.category);
  const sub = getSubcategory(product.category, product.subcategory);
  const guides = relatedArticles(product, usePublicArticles().articles);
  const lessons = relatedCourses(product, usePublicVideos().videos);
  const colors = COLORS.filter((c) => product.colors.includes(c.id));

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
        <div className="aspect-square rounded-3xl overflow-hidden bg-cream-100">
          <ProductImage
            src={product.imageUrl}
            alt={product.title}
            pet={product.petTypes[0] ?? product.category}
            priority
          />
        </div>

        <div className="space-y-5">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-forest-800">{product.title}</h1>
          {product.rating !== null && (
            <p className="flex items-center gap-1 text-forest-600">
              <Star size={18} className="fill-warning-500 text-warning-500" aria-hidden />
              {product.rating.toFixed(1)}
            </p>
          )}
          <PriceTag product={product} large />
          {product.description && (
            <p className="text-forest-600 leading-relaxed whitespace-pre-line">{product.description}</p>
          )}
          {colors.length > 0 && (
            <p className="text-sm text-forest-600">צבעים: {colors.map((c) => c.label).join(", ")}</p>
          )}
          <p className="text-sm text-forest-500">חנות: <span className="font-semibold text-forest-700">{sourceLabel(product.source, product.sourceLabel)}</span></p>
          <BuyButton href={product.affiliateLink} source={product.source} sourceLabel={product.sourceLabel} productId={product.id} productName={product.title} className="w-full sm:w-auto !text-base" />
          <p className="text-xs text-forest-400">המחיר הקובע הוא זה שמופיע באתר החנות.</p>
        </div>
      </div>

      <OffersTable product={product} />

      {(product.summaryHe || product.bestFor || (product.pros?.length ?? 0) > 0 || (product.cons?.length ?? 0) > 0) && (
        <section className="mt-10 space-y-4" data-testid="product-editorial">
          {product.summaryHe && <p className="text-forest-700 leading-relaxed max-w-3xl">{product.summaryHe}</p>}
          {product.bestFor && (
            <p className="rounded-2xl bg-cream-100 p-4 text-forest-700"><strong>למי זה מתאים: </strong>{product.bestFor}</p>
          )}
          {(product.pros?.length || product.cons?.length) ? (
            <div className="grid gap-4 md:grid-cols-2">
              {product.pros?.length ? (
                <div className="rounded-2xl border border-success-200 p-4">
                  <h2 className="font-semibold text-forest-800 mb-2">יתרונות</h2>
                  <ul className="list-disc ps-5 space-y-1 text-forest-700">{product.pros.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
              ) : null}
              {product.cons?.length ? (
                <div className="rounded-2xl border border-cream-300 p-4">
                  <h2 className="font-semibold text-forest-800 mb-2">חסרונות</h2>
                  <ul className="list-disc ps-5 space-y-1 text-forest-700">{product.cons.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </section>
      )}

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

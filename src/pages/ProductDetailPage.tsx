import { useState } from 'react';
import {
  ChevronLeft, ShoppingBag, ExternalLink, Check, Truck,
  Shield, RotateCcw, Star, ThumbsUp,
} from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { useProducts } from '@/hooks/useProducts';
import { StarRating } from '@/components/site/StarRating';
import { Badge } from '@/components/site/Badge';
import { SpecTable } from '@/components/site/SpecTable';
import { ProductCard } from '@/components/site/ProductCard';
import type { Product } from '@/types';

interface ProductDetailPageProps {
  product: Product;
  onBack: () => void;
  onViewProduct: (product: Product) => void;
}

export function ProductDetailPage({ product, onBack, onViewProduct }: ProductDetailPageProps) {
  const { t, lang, dir } = useLang();
  const { products } = useProducts();
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0] || '');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'specs' | 'reviews'>('specs');

  const name = lang === 'he' ? product.nameHe : product.name;
  const description = lang === 'he' ? product.descriptionHe : product.description;
  const Back = dir === 'rtl' ? ChevronLeft : ChevronLeft;

  const related = products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);

  return (
    <div className="pt-20 lg:pt-24 animate-fade-in">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <button onClick={onBack} className="flex items-center gap-1 text-sm text-forest-500 hover:text-forest-700 transition-colors mb-6">
          <Back size={16} /> {t.articles.backToArticles}
        </button>

        <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Image */}
          <div className="relative">
            <div className="glass-card rounded-3xl overflow-hidden">
              <div className="aspect-square">
                <img src={product.image} alt={name} className="w-full h-full object-cover" />
              </div>
            </div>
            <div className="absolute top-4 start-4 flex flex-col gap-2">
              {product.featured && <Badge variant="accent">{t.misc.featured}</Badge>}
              {product.isNew && <Badge variant="new">{t.misc.newest}</Badge>}
              {product.trending && <Badge variant="success">{t.misc.trending}</Badge>}
            </div>
          </div>

          {/* Info */}
          <div>
            <p className="text-sm text-forest-400 font-medium uppercase tracking-wide mb-2">{product.brand}</p>
            <h1 className="font-display text-2xl md:text-3xl font-700 text-forest-800 leading-tight">{name}</h1>

            <div className="mt-3 flex items-center gap-3">
              <StarRating rating={product.rating} size="md" showValue />
              <span className="text-sm text-forest-500">
                {t.product.basedOn} {product.reviewCount} {t.product.reviews}
              </span>
            </div>

            <div className="mt-5 flex items-baseline gap-3">
              <span className="text-3xl font-bold text-forest-800">${product.price.toFixed(2)}</span>
              {product.originalPrice && (
                <span className="text-lg text-forest-400 line-through">${product.originalPrice.toFixed(2)}</span>
              )}
              {product.originalPrice && (
                <Badge variant="error">-{Math.round((1 - product.price / product.originalPrice) * 100)}%</Badge>
              )}
            </div>

            <p className="mt-5 text-forest-600 leading-relaxed">{description}</p>

            {/* Colors */}
            {product.colors && product.colors.length > 0 && (
              <div className="mt-5">
                <p className="text-sm font-semibold text-forest-700 mb-2">{t.product.color}</p>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`px-4 py-2 rounded-full text-sm font-medium border-2 transition-all ${
                        selectedColor === color
                          ? 'border-forest-600 bg-forest-50 text-forest-700'
                          : 'border-cream-200 text-forest-500 hover:border-forest-300'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity + Buy */}
            <div className="mt-6 flex items-center gap-3">
              <div className="flex items-center border-2 border-cream-300 rounded-full overflow-hidden">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-4 py-2.5 text-forest-600 hover:bg-cream-100 transition-colors font-bold"
                >−</button>
                <span className="px-4 py-2.5 font-semibold text-forest-800 min-w-[3rem] text-center">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="px-4 py-2.5 text-forest-600 hover:bg-cream-100 transition-colors font-bold"
                >+</button>
              </div>
              <button className="btn-primary flex-1">
                <ShoppingBag size={18} /> {t.product.addToCart}
              </button>
            </div>

            <a
              href={product.affiliateUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-accent w-full mt-3"
            >
              <ExternalLink size={18} /> {t.product.buyNow}
            </a>

            {/* Trust badges */}
            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                { icon: Truck, label: t.product.fastShipping },
                { icon: Shield, label: t.product.qualityGuaranteed },
                { icon: RotateCcw, label: t.product.easyReturns },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className="flex flex-col items-center text-center gap-1 p-3 rounded-xl bg-cream-100">
                    <Icon size={20} className="text-forest-600" />
                    <span className="text-xs font-medium text-forest-600">{item.label}</span>
                  </div>
                );
              })}
            </div>

            {/* Tags */}
            <div className="mt-5 flex flex-wrap gap-2">
              {product.tags.map((tag) => (
                <span key={tag} className="tag-pill bg-cream-100 text-forest-500">#{tag}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Tabs: Specs / Reviews */}
        <div className="mt-12">
          <div className="flex gap-2 border-b border-cream-200">
            {[
              { id: 'specs', label: t.product.specifications },
              { id: 'reviews', label: `${t.product.reviews} (${product.reviewCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-6 py-3 font-semibold text-sm border-b-2 transition-colors -mb-px ${
                  activeTab === tab.id
                    ? 'border-terra-500 text-terra-600'
                    : 'border-transparent text-forest-500 hover:text-forest-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mt-6">
            {activeTab === 'specs' && (
              <div className="animate-fade-in max-w-2xl">
                <SpecTable specs={product.specs} />
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="animate-fade-in space-y-4 max-w-3xl">
                {product.reviews.map((review) => (
                  <div key={review.id} className="glass-card rounded-2xl p-5">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-forest-100 flex items-center justify-center font-bold text-forest-700">
                          {review.author.charAt(0)}
                        </div>
                        <div>
                          <p className="font-semibold text-forest-800 text-sm">{review.author}</p>
                          <div className="flex items-center gap-2">
                            <StarRating rating={review.rating} />
                            <span className="text-xs text-forest-400">{review.date}</span>
                          </div>
                        </div>
                      </div>
                      {review.verified && (
                        <Badge variant="success"><Check size={12} /> {t.product.verifiedReview}</Badge>
                      )}
                    </div>
                    <h4 className="font-semibold text-forest-800 mt-3">{review.title}</h4>
                    <p className="text-sm text-forest-600 mt-1 leading-relaxed">{review.body}</p>
                    <div className="mt-3 flex items-center gap-2">
                      <button className="flex items-center gap-1 text-xs text-forest-400 hover:text-forest-600 transition-colors">
                        <ThumbsUp size={14} /> {t.product.helpful}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <div className="mt-16">
            <h2 className="section-title mb-6">{t.product.relatedProducts}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} onView={onViewProduct} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

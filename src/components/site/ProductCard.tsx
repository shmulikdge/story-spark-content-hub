import { ShoppingBag, ExternalLink, Eye } from 'lucide-react';
import type { Product } from '@/types';
import { useLang } from '@/i18n/LanguageContext';
import { StarRating } from './StarRating';
import { Badge } from './Badge';

interface ProductCardProps {
  product: Product;
  onView?: (product: Product) => void;
  onAddToCart?: (product: Product) => void;
}

export function ProductCard({ product, onView, onAddToCart }: ProductCardProps) {
  const { lang, t } = useLang();
  const name = lang === 'he' ? product.nameHe : product.name;
  const desc = lang === 'he' ? product.descriptionHe : product.description;

  return (
    <div className="group glass-card rounded-2xl overflow-hidden card-hover">
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-cream-100">
        <img
          src={product.image}
          alt={name}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        <div className="absolute top-3 start-3 flex flex-col gap-1.5">
          {product.featured && <Badge variant="accent">{t.misc.featured}</Badge>}
          {product.isNew && <Badge variant="new">{t.misc.newest}</Badge>}
          {product.trending && <Badge variant="success">{t.misc.trending}</Badge>}
        </div>
        <div className="absolute top-3 end-3">
          {product.originalPrice && (
            <Badge variant="error">-{Math.round((1 - product.price / product.originalPrice) * 100)}%</Badge>
          )}
        </div>
        {/* Quick view overlay */}
        <div className="absolute inset-0 bg-forest-950/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
          <button
            onClick={() => onView?.(product)}
            className="px-4 py-2 rounded-full bg-white/90 text-forest-800 font-semibold text-sm flex items-center gap-2 transform translate-y-2 group-hover:translate-y-0 transition-transform duration-300 hover:bg-white"
          >
            <Eye size={16} /> {t.product.viewDetails}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <p className="text-xs text-forest-400 font-medium uppercase tracking-wide mb-1">{product.brand}</p>
        <h3
          className="font-display text-base font-semibold text-forest-800 line-clamp-2 cursor-pointer hover:text-forest-600 transition-colors"
          onClick={() => onView?.(product)}
        >
          {name}
        </h3>
        <p className="text-sm text-forest-500 mt-1 line-clamp-2">{desc}</p>

        <div className="mt-3">
          <StarRating rating={product.rating} showValue count={product.reviewCount} />
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-bold text-forest-800">${product.price.toFixed(2)}</span>
            {product.originalPrice && (
              <span className="text-sm text-forest-400 line-through">${product.originalPrice.toFixed(2)}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onView?.(product)}
              className="p-2 rounded-full bg-forest-50 text-forest-600 hover:bg-forest-100 transition-colors"
              aria-label={t.product.viewDetails}
            >
              <ExternalLink size={18} />
            </button>
            <button
              onClick={() => onAddToCart?.(product)}
              className="p-2 rounded-full bg-forest-600 text-cream-50 hover:bg-forest-700 transition-colors"
              aria-label={t.product.addToCart}
            >
              <ShoppingBag size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

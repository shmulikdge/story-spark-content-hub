import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ExternalLink, Star } from "lucide-react";
import { getColor, getSubcategory } from "@/data/taxonomy";
import type { ColorId } from "@/lib/colors";
import { discountPercent, formatPrice, safeHttpsUrl } from "@/lib/format";
import { ctaLabel, sourceLabel as storeName } from "@/lib/sources";
import { trackAffiliateClick } from "@/lib/analytics";
import { useStoreRules } from "@/hooks/useStoreRules";
import { productPriceAllowed, relFor } from "@/lib/compliance";
import type { Product } from "@/types/product";

/** כפתור רכישה: נפתח בלשונית חדשה, מסומן כקישור שותפים, והטקסט נגזר מהחנות. הקישור לעולם לא משתנה. */
export function BuyButton({ href, source = "aliexpress", sourceLabel, className = "", productId, productName, offerType = "card" }: { href: string; source?: string; sourceLabel?: string | null; className?: string; productId?: string; productName?: string; offerType?: string }) {
  const rules = useStoreRules().data;
  return (
    <a
      href={safeHttpsUrl(href)}
      target="_blank"
      rel={relFor(rules, source)}
      onClick={() => trackAffiliateClick({ productId, productName, source, offerType })}
      className={`btn-accent text-sm ${className}`}
    >
      {ctaLabel(source, sourceLabel)}
      <ExternalLink size={16} aria-hidden />
    </a>
  );
}

export function PriceTag({ product, large }: { product: Product; large?: boolean }) {
  const rules = useStoreRules().data;
  if (product.price !== null && !productPriceAllowed(rules, product.source)) {
    return <span className="text-sm text-forest-500">בדוק מחיר עדכני ב-{storeName(product.source, product.sourceLabel)}</span>;
  }
  if (product.price === null) {
    return <span className="text-sm text-forest-500">המחיר מופיע באתר החנות</span>;
  }
  return (
    <span className="flex items-baseline gap-2">
      <span className={`font-bold text-forest-800 ${large ? "text-3xl" : "text-xl"}`}>
        {formatPrice(product.price)}
      </span>
      {discountPercent(product.price, product.originalPrice) > 0 && (
        <span className="text-sm text-forest-400 line-through">{formatPrice(product.originalPrice!)}</span>
      )}
    </span>
  );
}

/** בחירת צבע בתוך הכרטיס: מוצגת רק כשה-API החזיר לפחות שתי וריאציות צבע מזוהות. */
function ColorSwatches({ product, value, onChange }: { product: Product; value?: ColorId; onChange: (c: ColorId) => void }) {
  if (product.colorVariants.length < 2) return null;
  return (
    <div role="group" aria-label="בחירת צבע" className="flex flex-wrap items-center gap-1.5">
      {product.colorVariants.map((v) => {
        const meta = getColor(v.color);
        if (!meta) return null;
        return (
          <button
            key={v.color}
            type="button"
            title={meta.label}
            aria-label={meta.label}
            aria-pressed={value === v.color}
            onClick={() => onChange(v.color)}
            style={{ backgroundColor: meta.hex }}
            className={`w-5 h-5 rounded-full border border-forest-300 ${value === v.color ? "ring-2 ring-offset-1 ring-forest-600" : ""}`}
          />
        );
      })}
    </div>
  );
}

export function ProductCard({ product, activeColor }: { product: Product; activeColor?: string }) {
  const initial = product.colorVariants.find((v) => v.color === activeColor)?.color;
  const [picked, setPicked] = useState<ColorId | undefined>(initial);
  // אם המסנן בקטלוג השתנה, הכרטיס עוקב אחריו עד שהגולש בוחר צבע בעצמו
  const [lastFilter, setLastFilter] = useState(activeColor);
  if (lastFilter !== activeColor) {
    setLastFilter(activeColor);
    setPicked(initial);
  }
  const variantImage = product.colorVariants.find((v) => v.color === picked)?.imageUrl;
  const imageUrl = variantImage ?? product.imageUrl;
  const discount = discountPercent(product.price, product.originalPrice);
  const subLabel = getSubcategory(product.category, product.subcategory)?.label;

  return (
    <article className="group glass-card rounded-2xl overflow-hidden card-hover flex flex-col h-full">
      <Link
        to="/product/$productId"
        params={{ productId: product.id }}
        className="relative block aspect-square overflow-hidden bg-cream-100"
      >
        {imageUrl && (
          <img
            src={imageUrl}
            alt={product.title}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        {discount > 0 && (
          <span className="absolute top-3 end-3 tag-pill bg-error-600 text-white">
            <bdi dir="ltr">-{discount}%</bdi>
          </span>
        )}
      </Link>

      <div className="p-3 sm:p-4 flex flex-col gap-2 flex-1">
        <p className="flex items-center justify-between gap-2 text-xs text-forest-400 font-medium">
          <span>{subLabel}</span>
          <span className="rounded-full bg-cream-200 text-forest-600 px-2 py-0.5 font-semibold" data-testid="source-badge">{storeName(product.source, product.sourceLabel)}</span>
        </p>
        <h3 className="font-display text-sm sm:text-base font-semibold text-forest-800 line-clamp-2">
          <Link to="/product/$productId" params={{ productId: product.id }} className="hover:text-forest-600">
            {product.title}
          </Link>
        </h3>
        <ColorSwatches product={product} value={picked} onChange={setPicked} />
        {product.rating !== null && (
          <p className="flex items-center gap-1 text-sm text-forest-600">
            <Star size={14} className="fill-warning-500 text-warning-500" aria-hidden />
            {product.rating.toFixed(1)}
          </p>
        )}
        <div className="mt-auto space-y-3">
          <PriceTag product={product} />
          <BuyButton href={product.affiliateLink} source={product.source} sourceLabel={product.sourceLabel} productId={product.id} productName={product.title} className="w-full !px-3 !py-2.5" />
        </div>
      </div>
    </article>
  );
}

export function ProductGrid({ products, activeColor }: { products: Product[]; activeColor?: string }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} activeColor={activeColor} />
      ))}
    </div>
  );
}

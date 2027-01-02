import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { BuyButton, PriceTag } from "@/components/site/ProductCard";
import { useStoreRules } from "@/hooks/useStoreRules";
import { productPriceAllowed } from "@/lib/compliance";
import { formatPrice } from "@/lib/format";
import { clampQty, estimatedTotal, matchVariant, previewVariant, variantOptions, type VariantChoice } from "@/lib/productView";
import { COLORS } from "@/data/taxonomy";
import { sourceLabel } from "@/lib/sources";
import { SIZES } from "@/lib/catalog";
import type { Product } from "@/types/product";

/**
 * בלוק בחירה לפני רכישה. בוררי גודל/סוג/צבע פעילים רק כשיש וריאנטים מאומתים ב-variants_json
 * (כל אחד עם קישור שותפים משלו). בלי וריאנטים: תגיות מידע בלבד, כדי לא להטעות. כמות היא מקומית ומשפיעה רק על הערכת הסכום.
 */
export interface PurchasePreview { imageUrl?: string; price: number | null }

export function ProductPurchase({ product, onPreview }: { product: Product; onPreview?: (p: PurchasePreview) => void }) {
  const rules = useStoreRules().data;
  const { variants, size, type, color } = variantOptions(product.variants);
  const [choice, setChoice] = useState<VariantChoice>({});
  const [qty, setQty] = useState(1);
  const selectable = variants.length > 0;
  const picked = selectable ? matchVariant(variants, choice) : undefined;
  // תצוגה מקדימה כבר אחרי בחירה חלקית (תמונה, מחיר, מלאי). הקישור משתנה רק בבחירה מלאה
  const shownVariant = picked ?? (selectable ? previewVariant(variants, choice) : undefined);
  const soldOut = shownVariant?.inStock === false || shownVariant?.stock === 0;
  const href = picked?.affiliateUrl ?? product.affiliateLink;
  const basePrice = shownVariant?.price ?? product.price;
  useEffect(() => { onPreview?.({ imageUrl: shownVariant?.imageUrl, price: basePrice }); }, [shownVariant?.imageUrl, basePrice, onPreview]);
  const priceShown = basePrice !== null && productPriceAllowed(rules, product.source);
  const total = priceShown ? estimatedTotal(basePrice, qty) : null;
  const needsChoice = selectable && !picked;
  const colorObjs = COLORS.filter((c) => product.colors.includes(c.id));
  const sizeInfo = SIZES.find((s) => s.id === product.petSize)?.label ?? (product.petSize === "all" ? "כל הגדלים" : null);

  const group = (label: string, key: keyof VariantChoice, values: string[]) => values.length > 0 && (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-forest-600">{label}:</span>
      {values.map((v) => {
        const swatch = key === "color" ? variants.find((x) => x.color === v && x.imageUrl)?.imageUrl : undefined;
        return (
          <button key={v} type="button" role="radio" aria-checked={choice[key] === v} onClick={() => setChoice((c) => ({ ...c, [key]: c[key] === v ? undefined : v }))}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${choice[key] === v ? "border-forest-600 bg-forest-600 text-cream-50" : "border-forest-200 bg-white hover:bg-cream-100"}`}>
            {swatch && <img src={swatch} alt="" width={20} height={20} loading="lazy" className="h-5 w-5 rounded-full object-cover" />}{v}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="space-y-4" data-testid="product-purchase">
      {shownVariant && shownVariant.price != null && productPriceAllowed(rules, product.source) ? <p className="text-2xl font-bold text-forest-800" data-testid="variant-price">{formatPrice(shownVariant.price)}</p> : <PriceTag product={product} large />}
      {shownVariant && (soldOut || (typeof shownVariant.stock === "number" && shownVariant.stock > 0 && shownVariant.stock <= 5)) && (
        <p role="status" className={`text-sm font-semibold ${soldOut ? "text-error-600" : "text-warning-700"}`} data-testid="variant-stock">{soldOut ? "הווריאנט שבחרתם אזל מהמלאי" : `נותרו ${shownVariant.stock} יחידות בלבד`}</p>
      )}

      {selectable ? (
        <div className="space-y-2" data-testid="variant-selectors">
          {group("גודל", "size", size)}
          {group("סוג", "type", type)}
          {group("צבע", "color", color)}
          {needsChoice && <p className="text-xs text-forest-500">בחרו את כל האפשרויות כדי לעבור לקישור הווריאנט המתאים. עד אז הקישור מוביל לעמוד המוצר הכללי.</p>}
        </div>
      ) : (
        (sizeInfo || colorObjs.length > 0) && (
          <div className="flex flex-wrap gap-2 text-xs" data-testid="info-tags" aria-label="מידע על המוצר">
            {sizeInfo && <span className="rounded-full bg-cream-100 px-3 py-1 text-forest-700">גודל: {sizeInfo}</span>}
            {colorObjs.map((c) => <span key={c.id} className="rounded-full bg-cream-100 px-3 py-1 text-forest-700">צבע: {c.label}</span>)}
            <span className="text-forest-400 self-center">הבחירה בפועל נעשית באתר החנות</span>
          </div>
        )
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center rounded-full border border-forest-200" role="group" aria-label="כמות">
          <button type="button" aria-label="הפחתת כמות" className="p-2 disabled:opacity-40" disabled={qty <= 1} onClick={() => setQty((q) => clampQty(q - 1))}><Minus size={16} /></button>
          <input aria-label="כמות" inputMode="numeric" className="w-10 bg-transparent text-center text-sm" value={qty} onChange={(e) => setQty(clampQty(Number(e.target.value.replace(/\D/g, ""))))} />
          <button type="button" aria-label="הוספת כמות" className="p-2 disabled:opacity-40" disabled={qty >= 99} onClick={() => setQty((q) => clampQty(q + 1))}><Plus size={16} /></button>
        </div>
        {total !== null && qty > 1 && <p className="text-sm text-forest-700" data-testid="estimated-total">סכום משוער ל-{qty} יחידות: <strong>{formatPrice(total)}</strong> <span className="text-forest-400">(לא כולל משלוח)</span></p>}
      </div>

      <p className="text-sm text-forest-500">חנות: <span className="font-semibold text-forest-700">{sourceLabel(product.source, product.sourceLabel)}</span></p>
      {soldOut
        ? <button type="button" disabled className="btn-outline w-full sm:w-auto !text-base opacity-60">אזל מהמלאי בווריאנט זה</button>
        : <BuyButton href={href} source={product.source} sourceLabel={product.sourceLabel} productId={product.id} productName={product.title} className="w-full sm:w-auto !text-base" />}
      <p className="text-xs text-forest-400" data-testid="checkout-note">המלאי, הווריאנט והמשלוח הסופיים מאושרים בקופת החנות. המחיר הקובע הוא זה שמופיע באתר החנות. הכמות כאן להערכה בלבד ואינה מועברת לחנות.</p>
    </div>
  );
}

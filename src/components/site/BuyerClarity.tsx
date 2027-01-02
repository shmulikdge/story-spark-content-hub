import { AlertTriangle, Truck, Calculator } from "lucide-react";
import { useOffers } from "@/hooks/useOffers";
import { useStoreRules } from "@/hooks/useStoreRules";
import { bestOffer, offersOrFallback } from "@/lib/offers";
import { productPriceAllowed } from "@/lib/compliance";
import { productShipping } from "@/lib/productView";
import { IMPORT_DISCLAIMER, importEstimateText, israelImportEstimate } from "@/lib/israelImport";
import { buildImportAlert } from "@/lib/importAlert";
import type { Product } from "@/types/product";

export const SHIPPING_EXACT_AT_STORE = "מחיר משלוח מדויק נקבע בעמוד החנות לפי בחירת משלוח";

/**
 * בהירות לפני רכישה: משלוח אמיתי (או הודעה כנה כשאין), הערכת מע"מ/מכס ליבוא אישי, והתראת יבוא לציוד אלחוטי.
 * בלי נתון אמיתי לא ממציאים מחיר משלוח. הערכת המס מסומנת במפורש כהערכה.
 */
export function BuyerClarity({ product, price }: { product: Product; price: number | null }) {
  const offers = offersOrFallback(useOffers(product.id).data ?? [], product);
  const rules = useStoreRules().data;
  const best = bestOffer(offers.filter((o) => o.inStock)) ?? offers[0] ?? null;
  const { view, costIls } = productShipping(product, best);
  const shown = price !== null && productPriceAllowed(rules, product.source);
  const estimate = shown ? importEstimateText(israelImportEstimate({ priceIls: price, shippingIls: costIls })) : null;
  const alert = product.importAlert ?? buildImportAlert(product.title, product.originalTitle, product.description);

  return (
    <div className="space-y-3 text-sm" data-testid="buyer-clarity">
      <p className="flex items-start gap-2 text-forest-700" data-testid="shipping-line">
        <Truck size={18} className="mt-0.5 shrink-0" aria-hidden />
        <span>
          {view.known ? [view.cost, view.days].filter(Boolean).join(" · ") : SHIPPING_EXACT_AT_STORE}
          {view.known && view.cost === null && <span className="block text-xs text-forest-500">{SHIPPING_EXACT_AT_STORE}</span>}
          {product.shippingNote && <span className="block text-xs text-forest-500">{product.shippingNote}</span>}
        </span>
      </p>
      {estimate && (
        <p className="flex items-start gap-2 rounded-xl bg-cream-100 p-3 text-forest-700" data-testid="import-estimate">
          <Calculator size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>{estimate}<span className="block text-xs text-forest-500">{IMPORT_DISCLAIMER}</span></span>
        </p>
      )}
      {alert && (
        <p role="note" className="flex items-start gap-2 rounded-xl border border-warning-300 bg-warning-100 p-3 text-warning-800" data-testid="import-alert">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>{alert}</span>
        </p>
      )}
    </div>
  );
}

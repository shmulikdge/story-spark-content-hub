import { productFacts, hasOptions } from "@/lib/productFacts";
import type { Product } from "@/types/product";

/** טבלת "פרטים בקצרה" + הודעה על אפשרויות בחירה בחנות. */
export function ProductFacts({ product }: { product: Product }) {
  const facts = productFacts(product);
  return (
    <div className="space-y-3" data-testid="product-facts">
      {facts.length > 0 && (
        <table className="w-full overflow-hidden rounded-2xl border border-cream-200 bg-white text-sm">
          <caption className="sr-only">פרטים בקצרה</caption>
          <tbody className="divide-y divide-cream-200">
            {facts.map((f) => <tr key={f.label}><th scope="row" className="w-2/5 bg-cream-50 p-2.5 text-start font-semibold text-forest-700">{f.label}</th><td className="p-2.5 text-forest-700">{f.value}</td></tr>)}
          </tbody>
        </table>
      )}
      <p className="rounded-xl bg-cream-100 p-3 text-xs text-forest-600" data-testid="options-note">
        {hasOptions(product) ? "למוצר הזה קיימות כמה אפשרויות (צבע, גודל או צורה). " : "ייתכנו למוצר אפשרויות נוספות כמו מידה, צבע או צורה. "}
        את הבחירה הסופית עושים בעמוד המוצר באתר החנות. בדקו אותה לפני הרכישה.
      </p>
    </div>
  );
}

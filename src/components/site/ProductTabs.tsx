import { useId, useState } from "react";
import { ArticleBody } from "@/components/site/ArticleBody";
import { featureLabel } from "@/lib/facets";
import { shippingView } from "@/lib/productView";
import { sourceLabel } from "@/lib/sources";
import type { Offer } from "@/lib/offers";
import type { Product } from "@/types/product";

type TabId = "info" | "specs" | "proscons" | "faq" | "shipping";

/** טאבים: מידע, מפרט (specs_json), יתרונות וחסרונות, שאלות נפוצות, משלוח. טאב בלי תוכן לא מוצג. */
export function ProductTabs({ product, offers }: { product: Product; offers: Offer[] }) {
  const base = useId();
  const tabs: { id: TabId; label: string; show: boolean }[] = [
    { id: "info", label: "מידע", show: true },
    { id: "specs", label: "מפרט ורכיבים", show: !!product.specs?.length },
    { id: "proscons", label: "יתרונות וחסרונות", show: !!(product.pros?.length || product.cons?.length) },
    { id: "faq", label: "שאלות נפוצות", show: !!product.faq?.length },
    { id: "shipping", label: "משלוח", show: true },
  ];
  const visible = tabs.filter((t) => t.show);
  const [active, setActive] = useState<TabId>("info");
  const features = product.facets?.features ?? [];

  return (
    <section className="mt-10" data-testid="product-tabs" aria-label="פרטי המוצר">
      <div role="tablist" aria-label="פרטי המוצר" className="flex gap-2 overflow-x-auto border-b border-cream-200 pb-2">
        {visible.map((t) => (
          <button key={t.id} id={`${base}-t-${t.id}`} role="tab" type="button" aria-selected={active === t.id} aria-controls={`${base}-p-${t.id}`}
            onClick={() => setActive(t.id)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold ${active === t.id ? "bg-forest-700 text-cream-50" : "text-forest-700 hover:bg-cream-100"}`}>{t.label}</button>
        ))}
      </div>
      <div id={`${base}-p-${active}`} role="tabpanel" aria-labelledby={`${base}-t-${active}`} className="pt-4 max-w-3xl space-y-4 text-forest-700">
        {active === "info" && (
          <>
            {product.summaryHe && <p className="leading-relaxed">{product.summaryHe}</p>}
            {product.description && <ArticleBody text={product.description} />}
            {product.bestFor && <p className="rounded-2xl bg-cream-100 p-4"><strong>למי זה מתאים: </strong>{product.bestFor}</p>}
            {product.notFor && <p className="rounded-2xl bg-cream-100 p-4"><strong>למי זה פחות מתאים: </strong>{product.notFor}</p>}
            {features.length > 0 && <ul className="flex flex-wrap gap-2" aria-label="תכונות">{features.map((f) => <li key={f} className="rounded-full bg-cream-100 px-3 py-1 text-xs">{featureLabel(f)}</li>)}</ul>}
            {!product.summaryHe && !product.description && !product.bestFor && <p className="text-sm text-forest-500">פרטים נוספים באתר החנות.</p>}
          </>
        )}
        {active === "specs" && (
          <table className="w-full text-sm border border-cream-200 rounded-xl overflow-hidden"><tbody className="divide-y divide-cream-200">
            {(product.specs ?? []).map((s) => <tr key={s.label}><th scope="row" className="w-1/3 bg-cream-50 p-3 text-start font-semibold">{s.label}</th><td className="p-3">{s.value}</td></tr>)}
          </tbody></table>
        )}
        {active === "proscons" && (
          <div className="grid gap-4 md:grid-cols-2">
            {product.pros?.length ? <div className="rounded-2xl border border-success-200 p-4"><h3 className="font-semibold text-forest-800 mb-2">יתרונות</h3><ul className="list-disc ps-5 space-y-1">{product.pros.map((x) => <li key={x}>{x}</li>)}</ul></div> : null}
            {product.cons?.length ? <div className="rounded-2xl border border-cream-300 p-4"><h3 className="font-semibold text-forest-800 mb-2">חסרונות</h3><ul className="list-disc ps-5 space-y-1">{product.cons.map((x) => <li key={x}>{x}</li>)}</ul></div> : null}
          </div>
        )}
        {active === "faq" && (
          <div className="space-y-2">
            {(product.faq ?? []).map((f) => (
              <details key={f.q} className="rounded-xl border border-cream-200 bg-white p-3">
                <summary className="cursor-pointer font-semibold text-forest-800">{f.q}</summary>
                <p className="mt-2 text-sm leading-relaxed">{f.a}</p>
              </details>
            ))}
          </div>
        )}
        {active === "shipping" && (
          <div className="space-y-3 text-sm">
            <ul className="divide-y divide-cream-200 rounded-xl border border-cream-200 bg-white" data-testid="shipping-list">
              {offers.map((o) => {
                const v = shippingView(o);
                return (
                  <li key={o.store} className="flex flex-wrap justify-between gap-2 p-3">
                    <span className="font-semibold text-forest-800">{sourceLabel(o.store, o.store === product.source ? product.sourceLabel : null)}</span>
                    <span>{v.known ? [v.cost, v.days].filter(Boolean).join(" · ") + (v.cost === null ? " · עלות המשלוח בקופת החנות" : "") : v.label}</span>
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-forest-400">נתוני משלוח מוצגים רק כשהחנות מחזירה אותם ליעד ישראל. אחרת התנאים הסופיים מחושבים בקופת החנות.</p>
          </div>
        )}
      </div>
    </section>
  );
}

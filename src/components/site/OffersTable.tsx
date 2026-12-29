import { ExternalLink } from "lucide-react";
import { useAffiliateSources } from "@/hooks/useAffiliate";
import { bestOffer, offersOrFallback, priceDisplay, sortOffers, type Offer } from "@/lib/offers";
import { formatPrice, safeHttpsUrl } from "@/lib/format";
import { sourceLabel } from "@/lib/sources";
import { trackAffiliateClick } from "@/lib/analytics";
import { useStoreRules } from "@/hooks/useStoreRules";
import { applyOfferCompliance, relFor } from "@/lib/compliance";
import { AffiliateDisclosure } from "@/components/site/AffiliateDisclosure";
import { useOffers } from "@/hooks/useOffers";
import { shippingView } from "@/lib/productView";
import type { Product } from "@/types/product";

const dateFmt = new Intl.DateTimeFormat("he-IL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** "איפה הכי משתלם לקנות?": כל ההצעות של מוצר אחד זו לצד זו. מחיר מוצג רק כשהוא טרי או ידני. */
export function OffersTable({ product }: { product: Product }) {
  const { data = [] } = useOffers(product.id);
  const names = new Map((useAffiliateSources().data ?? []).map((s) => [s.slug, s.display_name]));
  const rules = useStoreRules().data;
  const offers = sortOffers(applyOfferCompliance(offersOrFallback(data, product), rules));
  if (!offers.length) return null;
  const best = bestOffer(offers);
  const label = (o: Offer) => sourceLabel(o.store, names.get(o.store) ?? (o.store === product.source ? product.sourceLabel : null));

  return (
    <section aria-labelledby="offers-h" className="mt-10" data-testid="offers-table">
      <h2 id="offers-h" className="font-display text-xl font-semibold text-forest-800 mb-3">איפה הכי משתלם לקנות?</h2>
      <div className="overflow-x-auto rounded-2xl border border-cream-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-cream-100 text-forest-600">
            <tr>
              <th scope="col" className="text-start p-3">חנות</th>
              <th scope="col" className="text-start p-3">מחיר</th>
              <th scope="col" className="text-start p-3">זמינות</th>
              <th scope="col" className="text-start p-3">משלוח / אספקה</th>
              <th scope="col" className="p-3"><span className="sr-only">רכישה</span></th>
            </tr>
          </thead>
          <tbody>
            {offers.map((o) => {
              const name = label(o);
              const d = priceDisplay(o, name);
              return (
                <tr key={o.store} className="border-t border-cream-200 align-middle">
                  <th scope="row" className="text-start p-3 font-semibold text-forest-800">
                    {name}
                    {best?.store === o.store && offers.length > 1 && <span className="ms-2 rounded-full bg-success-100 px-2 py-0.5 text-xs text-success-700">הזול ביותר</span>}
                  </th>
                  <td className="p-3">
                    {d.kind === "price" ? (
                      <div>
                        <span className="font-bold text-forest-800">{formatPrice(d.price)}</span>
                        {d.originalPrice && d.originalPrice > d.price && <span className="ms-2 text-forest-400 line-through">{formatPrice(d.originalPrice)}</span>}
                        <p className="text-xs text-forest-400">
                          {d.note}{d.updatedAt ? ` · ${dateFmt.format(new Date(d.updatedAt))}` : ""}
                        </p>
                      </div>
                    ) : (
                      <span className="text-forest-500">{d.label}</span>
                    )}
                  </td>
                  <td className="p-3 text-forest-600">{o.inStock ? "במלאי" : "אזל / לא זמין"}</td>
                  <td className="p-3 text-forest-600" data-testid="offer-shipping">
                    {(() => { const s = shippingView(o); return s.known ? <>{s.cost && <span className="block">{s.cost}</span>}{s.days && <span className="block">{s.days}</span>}{!s.cost && <span className="block text-xs text-forest-400">עלות בקופת החנות</span>}</> : <span className="text-xs text-forest-500">{s.label}</span>; })()}
                  </td>
                  <td className="p-3 text-end">
                    <a
                      href={safeHttpsUrl(o.affiliateUrl)}
                      target="_blank"
                      rel={relFor(rules, o.store)}
                      onClick={() => trackAffiliateClick({ productId: product.id, productName: product.title, source: o.store, offerType: best?.store === o.store ? "best_price" : "alternative" })}
                      className="btn-accent text-sm whitespace-nowrap"
                    >
                      קנה ב-{name}
                      <ExternalLink size={16} aria-hidden />
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-forest-400">המחיר הקובע הוא זה שמופיע באתר החנות.</p>
      <AffiliateDisclosure className="mt-1" />
    </section>
  );
}

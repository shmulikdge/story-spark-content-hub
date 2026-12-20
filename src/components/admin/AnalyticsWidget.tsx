import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useProducts } from "@/hooks/useProducts";
import { clicksByStore, productGaps, topProducts, type ClickRow } from "@/lib/adminStats";
import { sourceLabel } from "@/lib/sources";

const DAYS = 30;

/** קליקים לפי חנות, המוצרים הנקלקים ביותר, ופערי תוכן בקטלוג. */
export function AnalyticsWidget() {
  const { products } = useProducts({ includeHidden: true });
  const clicks = useQuery({
    queryKey: ["affiliate", "clicks-30d"],
    queryFn: async (): Promise<ClickRow[]> => {
      const since = new Date(Date.now() - DAYS * 86400_000).toISOString();
      const { data, error } = await supabase.from("affiliate_clicks").select("source_slug,product_id,product_name").gte("created_at", since).limit(5000);
      if (error) throw error;
      return (data ?? []) as ClickRow[];
    },
  });
  const offerIds = useQuery({
    queryKey: ["offers", "ids"],
    queryFn: async () => {
      const { data } = await supabase.from("product_offers").select("product_id").limit(5000);
      return new Set(((data ?? []) as { product_id: string }[]).map((r) => r.product_id));
    },
  });
  const rows = clicks.data ?? [];
  const byStore = clicksByStore(rows);
  const top = topProducts(rows);
  const gaps = productGaps(products, offerIds.data ?? new Set());
  const gapItems = [
    { label: "ללא תמונה", list: gaps.noImage },
    { label: "ללא הצעות בחנויות", list: gaps.noOffers },
    { label: "ללא SEO או סיכום", list: gaps.noSeo },
  ];
  return (
    <div className="mt-8 grid gap-4 lg:grid-cols-3" data-testid="analytics-widget">
      <section className="rounded-2xl bg-white border border-cream-200 p-5">
        <h2 className="font-display text-lg font-semibold text-forest-800">קליקים לפי חנות ({DAYS} ימים)</h2>
        {clicks.isError ? <p className="mt-3 text-sm text-error-600">אין גישה לנתוני הקליקים</p> : !byStore.length ? <p className="mt-3 text-sm text-forest-500">עדיין אין קליקים.</p> : (
          <ul className="mt-3 space-y-2">
            {byStore.map((s) => (
              <li key={s.store} className="text-sm">
                <div className="flex justify-between"><span>{sourceLabel(s.store)}</span><strong>{s.clicks}</strong></div>
                <div className="h-1.5 rounded bg-cream-100"><div className="h-1.5 rounded bg-forest-500" style={{ width: `${(s.clicks / byStore[0]!.clicks) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="rounded-2xl bg-white border border-cream-200 p-5">
        <h2 className="font-display text-lg font-semibold text-forest-800">המוצרים הנקלקים ביותר</h2>
        {!top.length ? <p className="mt-3 text-sm text-forest-500">עדיין אין נתונים.</p> : (
          <ol className="mt-3 space-y-2 text-sm list-decimal ps-5">
            {top.map((p) => <li key={p.id}><Link to="/product/$productId" params={{ productId: p.id }} className="underline line-clamp-1">{p.name}</Link> <strong>({p.clicks})</strong></li>)}
          </ol>
        )}
      </section>
      <section className="rounded-2xl bg-white border border-cream-200 p-5">
        <h2 className="font-display text-lg font-semibold text-forest-800">פערים בקטלוג</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {gapItems.map((g) => (
            <li key={g.label} className="flex justify-between"><span>{g.label}</span><strong className={g.list.length ? "text-warning-700" : "text-success-700"}>{g.list.length}</strong></li>
          ))}
        </ul>
        <Link to="/admin/products" className="mt-3 inline-block text-sm underline text-forest-700">לניהול מוצרים</Link>
      </section>
    </div>
  );
}

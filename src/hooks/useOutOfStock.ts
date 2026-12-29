import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchAllOffers } from "@/lib/offersApi";

/** מוצרים שכל הצעותיהם אזלו. נטען רק כשמסנן "במלאי בלבד" פעיל. */
export function useOutOfStockIds(enabled: boolean): ReadonlySet<string> {
  const q = useQuery({ queryKey: ["offers", "all-stock"], queryFn: fetchAllOffers, enabled, staleTime: 5 * 60_000 });
  return useMemo(() => {
    const byProduct = new Map<string, boolean>();
    for (const o of q.data ?? []) if (o.productId) byProduct.set(o.productId, (byProduct.get(o.productId) ?? false) || o.inStock);
    return new Set([...byProduct].filter(([, anyInStock]) => !anyInStock).map(([id]) => id));
  }, [q.data]);
}

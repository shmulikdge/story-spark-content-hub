import { useQuery } from "@tanstack/react-query";
import { fetchOffers } from "@/lib/offersApi";

export function useOffers(productId?: string) {
  const real = !!productId && /^[0-9a-f-]{36}$/i.test(productId);
  return useQuery({
    queryKey: ["offers", productId],
    queryFn: () => fetchOffers(productId as string),
    enabled: real,
    staleTime: 60_000,
  });
}

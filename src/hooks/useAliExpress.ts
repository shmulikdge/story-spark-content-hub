import { useQuery } from "@tanstack/react-query";
import { getAliExpressProduct, searchAliExpress } from "@/lib/aliexpress";

export function useAliExpressSearch(request: { keywords: string; page: number } | null) {
  return useQuery({
    queryKey: ["aliexpress", "search", request],
    queryFn: () => searchAliExpress(request!.keywords, request!.page),
    enabled: !!request,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useAliExpressProduct(id: string) {
  const providerId = /^ae-\d{8,20}$/.test(id) ? id.slice(3) : "";
  return useQuery({
    queryKey: ["aliexpress", "product", providerId],
    queryFn: () => getAliExpressProduct(providerId),
    enabled: !!providerId,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

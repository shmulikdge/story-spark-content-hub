import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteProduct, fetchProducts, saveProduct } from "@/lib/products";

const KEY = ["products"] as const;

/** ברירת מחדל: רק מוצרים פעילים (מה שהגולש רואה). בלוח הניהול: includeHidden כדי לראות גם מוצרים שהוסתרו. */
export function useProducts({ includeHidden = false }: { includeHidden?: boolean } = {}) {
  const query = useQuery({ queryKey: KEY, queryFn: fetchProducts, staleTime: 5 * 60 * 1000 });
  const products = useMemo(
    () => (includeHidden ? query.data : query.data?.filter((p) => p.isActive)) ?? [],
    [query.data, includeHidden],
  );
  return {
    products,
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useProductMutations() {
  const queryClient = useQueryClient();
  const onSuccess = () => {
    void queryClient.invalidateQueries({ queryKey: ["offers"] });
    return queryClient.invalidateQueries({ queryKey: KEY });
  };
  return {
    save: useMutation({ mutationFn: saveProduct, onSuccess }),
    remove: useMutation({ mutationFn: deleteProduct, onSuccess }),
  };
}

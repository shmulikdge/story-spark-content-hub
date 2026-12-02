import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteProduct, fetchProducts, saveProduct } from "@/lib/products";

const KEY = ["products"] as const;

export function useProducts() {
  const query = useQuery({ queryKey: KEY, queryFn: fetchProducts, staleTime: 5 * 60 * 1000 });
  return {
    products: query.data ?? [],
    isLoading: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
  };
}

export function useProductMutations() {
  const queryClient = useQueryClient();
  const onSuccess = () => queryClient.invalidateQueries({ queryKey: KEY });
  return {
    save: useMutation({ mutationFn: saveProduct, onSuccess }),
    remove: useMutation({ mutationFn: deleteProduct, onSuccess }),
  };
}

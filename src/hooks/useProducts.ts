import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { refreshProductDetails } from "@/lib/refreshDetails";
import { deleteProduct, fetchProducts, saveProduct } from "@/lib/products";
import type { Product } from "@/types/product";

const KEY = ["products"] as const;

/** ברירת מחדל: רק מוצרים פעילים (מה שהגולש רואה). בלוח הניהול: includeHidden כדי לראות גם מוצרים שהוסתרו. */
export function useProducts({ includeHidden = false, initialData }: { includeHidden?: boolean; initialData?: Product[] } = {}) {
  const query = useQuery({ queryKey: KEY, queryFn: fetchProducts, staleTime: 5 * 60 * 1000, ...(initialData?.length ? { initialData } : {}) });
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
    save: useMutation({
      mutationFn: async (d: Parameters<typeof saveProduct>[0]) => {
        const id = await saveProduct(d);
        // מוצר AliExpress בלי גלריה: מושכים תמונות ופרטים ברקע (כשל לא חוסם את השמירה)
        if (d.source === "aliexpress" && d.aliexpressProductId && !d.galleryImages?.length) {
          void refreshProductDetails([id]).then(() => queryClient.invalidateQueries({ queryKey: KEY })).catch(() => undefined);
        }
        return id;
      },
      onSuccess,
    }),
    remove: useMutation({ mutationFn: deleteProduct, onSuccess }),
  };
}

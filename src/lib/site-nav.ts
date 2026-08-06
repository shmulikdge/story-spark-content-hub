import { useNavigate } from "@tanstack/react-router";
import type { Product } from "@/types";

/**
 * The ported pages navigate with string keys ("shop:dogs", "article:a1", ...).
 * This maps those keys onto real routes.
 */
export function useSiteNav() {
  const navigate = useNavigate();

  const onNavigate = (page: string) => {
    if (page.startsWith("shop:")) {
      void navigate({ to: "/shop/$category", params: { category: page.slice(5) } });
      return;
    }
    if (page.startsWith("article:")) {
      void navigate({ to: "/articles/$articleId", params: { articleId: page.slice(8) } });
      return;
    }
    const map: Record<string, string> = {
      home: "/",
      shop: "/shop",
      articles: "/articles",
      academy: "/academy",
      services: "/services",
      community: "/community",
      quiz: "/quiz",
      admin: "/admin",
    };
    void navigate({ to: map[page] ?? "/" });
  };

  const onViewProduct = (product: Product) => {
    void navigate({ to: "/product/$productId", params: { productId: product.id } });
  };

  return { onNavigate, onViewProduct };
}

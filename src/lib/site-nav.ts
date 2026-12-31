import { useNavigate } from "@tanstack/react-router";
import { PETS } from "@/data/taxonomy";

/** ניווט לפי מפתח טקסטואלי ("shop:dogs", "article:a1"). */
export function useSiteNav() {
  const navigate = useNavigate();

  const onNavigate = (page: string) => {
    if (page === "shop" || page.startsWith("shop:")) {
      const pet = PETS.find((p) => p.id === page.slice(5))?.id;
      void navigate({ to: "/shop", search: pet ? { pet } : {} });
      return;
    }
    if (page.startsWith("best:")) {
      void navigate({ to: "/best/$slug", params: { slug: page.slice(5) } });
      return;
    }
    if (page.startsWith("article:")) {
      void navigate({ to: "/articles/$articleId", params: { articleId: page.slice(8) } });
      return;
    }
    const map: Record<string, string> = {
      home: "/",
      articles: "/articles",
      academy: "/academy",
      services: "/services",
      community: "/community",
      quiz: "/quiz",
      admin: "/admin",
      tools: "/tools", bundles: "/bundles", about: "/about", faq: "/faq", contact: "/contact", disclosure: "/disclosure", privacy: "/privacy", terms: "/terms", accessibility: "/accessibility",
    };
    void navigate({ to: map[page] ?? "/" });
  };

  return { onNavigate };
}

const PAGE_PATHS: Record<string, string> = {
  home: "/", articles: "/articles", academy: "/academy", services: "/services",
  community: "/community", quiz: "/quiz", shop: "/shop",
  tools: "/tools", bundles: "/bundles", about: "/about", faq: "/faq", contact: "/contact", disclosure: "/disclosure", privacy: "/privacy", terms: "/terms", accessibility: "/accessibility",
};

/** כתובת אמיתית (href) לכל מפתח ניווט, כדי שהקישורים יהיו ניתנים לזחילה. */
export function hrefFor(page: string): string {
  if (page.startsWith("shop:")) {
    const pet = PETS.find((p) => p.id === page.slice(5))?.id;
    return pet ? `/shop?pet=${pet}` : "/shop";
  }
  if (page.startsWith("best:")) return `/best/${encodeURIComponent(page.slice(5))}`;
  if (page.startsWith("article:")) return `/articles/${encodeURIComponent(page.slice(8))}`;
  return PAGE_PATHS[page] ?? "/";
}

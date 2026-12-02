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
    };
    void navigate({ to: map[page] ?? "/" });
  };

  return { onNavigate };
}

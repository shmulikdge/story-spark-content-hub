import { createFileRoute } from "@tanstack/react-router";
import { ArticlesPage } from "@/pages/ArticlesPage";
import { useSiteNav } from "@/lib/site-nav";

export const Route = createFileRoute("/articles/")({
  head: () => ({
    meta: [
      { title: "מאמרים ומדריכים — פטבוטיק" },
      { name: "description", content: "מדריכים מקצועיים על תזונה, אילוף, בריאות וטיפוח חיות מחמד." },
      { property: "og:title", content: "מאמרים ומדריכים — פטבוטיק" },
      {
        property: "og:description",
        content: "מדריכים מקצועיים על תזונה, אילוף, בריאות וטיפוח חיות מחמד.",
      },
    ],
  }),
  component: ArticlesRoute,
});

function ArticlesRoute() {
  const { onNavigate } = useSiteNav();
  return <ArticlesPage onNavigate={onNavigate} />;
}

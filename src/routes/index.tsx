import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/pages/HomePage";
import { useSiteNav } from "@/lib/site-nav";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "פטבוטיק — הבוטיק של חיות המחמד" },
      {
        name: "description",
        content: "מוצרים נבחרים, מדריכים מקצועיים, אקדמיה ושירותים לבעלי חיות מחמד.",
      },
      { property: "og:title", content: "פטבוטיק — הבוטיק של חיות המחמד" },
      {
        property: "og:description",
        content: "מוצרים נבחרים, מדריכים מקצועיים, אקדמיה ושירותים לבעלי חיות מחמד.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { onNavigate } = useSiteNav();
  return <HomePage onNavigate={onNavigate} />;
}

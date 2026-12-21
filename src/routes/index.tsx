import { createFileRoute } from "@tanstack/react-router";
import { absUrl } from "@/lib/site";
import { HomePage } from "@/pages/HomePage";
import { useSiteNav } from "@/lib/site-nav";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Our Pet Path — מדריכים וציוד לחיות מחמד" },
      {
        name: "description",
        content: "מוצרים נבחרים, מדריכים מקצועיים, אקדמיה ושירותים לבעלי חיות מחמד.",
      },
      { property: "og:title", content: "Our Pet Path — מדריכים וציוד לחיות מחמד" },
      {
        property: "og:description",
        content: "מוצרים נבחרים, מדריכים מקצועיים, אקדמיה ושירותים לבעלי חיות מחמד.",
      },
      { property: "og:url", content: absUrl("/") },
    ],
    links: [{ rel: "canonical", href: absUrl("/") }],
  }),
  component: Index,
});

function Index() {
  const { onNavigate } = useSiteNav();
  return <HomePage onNavigate={onNavigate} />;
}

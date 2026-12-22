import { createFileRoute } from "@tanstack/react-router";
import { ArticlesPage } from "@/pages/ArticlesPage";
import { absUrl } from "@/lib/site";
import { useSiteNav } from "@/lib/site-nav";

const pick = (v: unknown, max = 60) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

export const Route = createFileRoute("/articles/")({
  validateSearch: (raw: Record<string, unknown>): { q?: string; pet?: string; topic?: string; sort?: "readtime" | "title" } => ({
    q: pick(raw["q"], 80),
    pet: pick(raw["pet"], 20),
    topic: pick(raw["topic"]),
    sort: raw["sort"] === "readtime" || raw["sort"] === "title" ? raw["sort"] : undefined,
  }),
  head: ({ match }) => ({
    links: [{ rel: "canonical", href: absUrl("/articles") }],
    meta: [
      ...(Object.values(match.search).some((v) => v !== undefined) ? [{ name: "robots", content: "noindex,follow" }] : []),
      { title: "מאמרים ומדריכים — Our Pet Path" },
      { name: "description", content: "מדריכים מקצועיים על תזונה, אילוף, בריאות וטיפוח חיות מחמד." },
      { property: "og:title", content: "מאמרים ומדריכים — Our Pet Path" },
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

import { createFileRoute } from "@tanstack/react-router";
import { CoursePage } from "@/pages/CoursePage";
import { absUrl } from "@/lib/site";

export const Route = createFileRoute("/academy/$slug")({
  validateSearch: (raw: Record<string, unknown>): { lesson?: number } => {
    const n = Math.floor(Number(raw["lesson"]));
    return Number.isFinite(n) && n >= 1 && n <= 999 ? { lesson: n } : {};
  },
  head: ({ params }) => ({
    meta: [
      { title: "קורס באקדמיה | Our Pet Path" },
      { name: "description", content: "קורס וידאו עם שיעורים: צפו בכל השיעורים ברצף." },
      { property: "og:url", content: absUrl(`/academy/${params.slug}`) },
    ],
    links: [{ rel: "canonical", href: absUrl(`/academy/${params.slug}`) }],
  }),
  component: CoursePage,
});

import { createFileRoute } from "@tanstack/react-router";
import { absUrl } from "@/lib/site";
import { CommunityPage } from "@/pages/CommunityPage";

export const Route = createFileRoute("/community")({
  head: () => ({
    links: [{ rel: "canonical", href: absUrl("/community") }],
    meta: [
      { name: "robots", content: "noindex,follow" },
      { title: "הקהילה — Our Pet Path" },
      { name: "description", content: "תמונות, סקרים ותכנים מקהילת בעלי חיות המחמד שלנו." },
      { property: "og:title", content: "הקהילה — Our Pet Path" },
      { property: "og:description", content: "תמונות, סקרים ותכנים מקהילת בעלי חיות המחמד שלנו." },
    ],
  }),
  component: CommunityPage,
});

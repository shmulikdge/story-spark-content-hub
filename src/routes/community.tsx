import { createFileRoute } from "@tanstack/react-router";
import { CommunityPage } from "@/pages/CommunityPage";

export const Route = createFileRoute("/community")({
  head: () => ({
    meta: [
      { title: "הקהילה — Our Pet Path" },
      { name: "description", content: "תמונות, סקרים ותכנים מקהילת בעלי חיות המחמד שלנו." },
      { property: "og:title", content: "הקהילה — Our Pet Path" },
      { property: "og:description", content: "תמונות, סקרים ותכנים מקהילת בעלי חיות המחמד שלנו." },
    ],
  }),
  component: CommunityPage,
});

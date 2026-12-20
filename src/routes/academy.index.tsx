import { createFileRoute } from "@tanstack/react-router";
import { AcademyPage } from "@/pages/AcademyPage";
import { parseAcademySearch } from "@/lib/academy";
import { absUrl } from "@/lib/site";

export const Route = createFileRoute("/academy/")({
  validateSearch: (raw: Record<string, unknown>) => parseAcademySearch(raw),
  head: () => ({
    meta: [
      { title: "אקדמיה וסרטוני הדרכה | Our Pet Path" },
      { name: "description", content: "קורסי וידאו והדרכות לאילוף, טיפוח ובריאות חיות מחמד." },
      { property: "og:title", content: "אקדמיה וסרטוני הדרכה | Our Pet Path" },
      { property: "og:description", content: "קורסי וידאו והדרכות לאילוף, טיפוח ובריאות חיות מחמד." },
      { property: "og:url", content: absUrl("/academy") },
    ],
    links: [{ rel: "canonical", href: absUrl("/academy") }],
  }),
  component: AcademyPage,
});

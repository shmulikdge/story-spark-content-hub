import { createFileRoute } from "@tanstack/react-router";
import { AcademyPage } from "@/pages/AcademyPage";

export const Route = createFileRoute("/academy")({
  head: () => ({
    meta: [
      { title: "אקדמיה וסרטוני הדרכה — פטבוטיק" },
      { name: "description", content: "קורסי וידאו והדרכות לאילוף, טיפוח ובריאות חיות מחמד." },
      { property: "og:title", content: "אקדמיה וסרטוני הדרכה — פטבוטיק" },
      {
        property: "og:description",
        content: "קורסי וידאו והדרכות לאילוף, טיפוח ובריאות חיות מחמד.",
      },
    ],
  }),
  component: AcademyPage,
});

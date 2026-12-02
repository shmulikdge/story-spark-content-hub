import { createFileRoute } from "@tanstack/react-router";
import { QuizPage } from "@/pages/QuizPage";

export const Route = createFileRoute("/quiz")({
  head: () => ({
    meta: [
      { title: "שאלון התאמה — פטבוטיק" },
      { name: "description", content: "ענו על כמה שאלות וקבלו המלצות מוצרים מותאמות אישית." },
      { property: "og:title", content: "שאלון התאמה — פטבוטיק" },
      {
        property: "og:description",
        content: "ענו על כמה שאלות וקבלו המלצות מוצרים מותאמות אישית.",
      },
    ],
  }),
  component: QuizPage,
});

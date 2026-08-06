import { createFileRoute } from "@tanstack/react-router";
import { ServicesPage } from "@/pages/ServicesPage";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "שירותים לבעלי חיות — פטבוטיק" },
      { name: "description", content: "ביטוח, טיולים, פנסיון וטיפוח — שירותי שותפים נבחרים." },
      { property: "og:title", content: "שירותים לבעלי חיות — פטבוטיק" },
      { property: "og:description", content: "ביטוח, טיולים, פנסיון וטיפוח — שירותי שותפים נבחרים." },
    ],
  }),
  component: ServicesPage,
});

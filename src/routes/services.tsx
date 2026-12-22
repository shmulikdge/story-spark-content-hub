import { createFileRoute } from "@tanstack/react-router";
import { absUrl } from "@/lib/site";
import { ServicesPage } from "@/pages/ServicesPage";

export const Route = createFileRoute("/services")({
  head: () => ({
    links: [{ rel: "canonical", href: absUrl("/services") }],
    meta: [
      { title: "שירותים לבעלי חיות — Our Pet Path" },
      { name: "description", content: "ביטוח, טיולים, פנסיון וטיפוח — שירותי שותפים נבחרים." },
      { property: "og:title", content: "שירותים לבעלי חיות — Our Pet Path" },
      { property: "og:description", content: "ביטוח, טיולים, פנסיון וטיפוח — שירותי שותפים נבחרים." },
    ],
  }),
  component: ServicesPage,
});

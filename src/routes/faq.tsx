import { createFileRoute } from "@tanstack/react-router";
import { parseLang } from "@/data/legal";
import { infoHead } from "@/lib/infoHead";
import { FaqPage } from "@/pages/InfoPages";

export const Route = createFileRoute("/faq")({
  validateSearch: (s: Record<string, unknown>): { lang?: "en" } => (parseLang(s["lang"]) === "en" ? { lang: "en" } : {}),
  head: ({ match }) => infoHead("faq", match.search.lang === "en" ? "en" : "he"),
  component: Page,
});

function Page() {
  const { lang } = Route.useSearch();
  return <FaqPage  lang={lang === "en" ? "en" : "he"} />;
}

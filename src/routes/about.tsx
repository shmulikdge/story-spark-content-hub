import { createFileRoute } from "@tanstack/react-router";
import { parseLang } from "@/data/legal";
import { infoHead } from "@/lib/infoHead";
import { LegalPage } from "@/pages/InfoPages";

export const Route = createFileRoute("/about")({
  validateSearch: (s: Record<string, unknown>): { lang?: "en" } => (parseLang(s["lang"]) === "en" ? { lang: "en" } : {}),
  head: ({ match }) => infoHead("about", match.search.lang === "en" ? "en" : "he"),
  component: Page,
});

function Page() {
  const { lang } = Route.useSearch();
  return <LegalPage k="about" lang={lang === "en" ? "en" : "he"} />;
}

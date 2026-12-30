import { createFileRoute } from "@tanstack/react-router";
import { parseLang } from "@/data/legal";
import { infoHead } from "@/lib/infoHead";
import { LegalPage } from "@/pages/InfoPages";

export const Route = createFileRoute("/disclosure")({
  validateSearch: (s: Record<string, unknown>): { lang?: "en" } => (parseLang(s["lang"]) === "en" ? { lang: "en" } : {}),
  head: ({ match }) => infoHead("disclosure", match.search.lang === "en" ? "en" : "he"),
  component: Page,
});

function Page() {
  const { lang } = Route.useSearch();
  return <LegalPage k="disclosure" lang={lang === "en" ? "en" : "he"} />;
}

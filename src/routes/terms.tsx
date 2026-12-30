import { createFileRoute } from "@tanstack/react-router";
import { parseLang } from "@/data/legal";
import { infoHead } from "@/lib/infoHead";
import { LegalPage } from "@/pages/InfoPages";

export const Route = createFileRoute("/terms")({
  validateSearch: (s: Record<string, unknown>): { lang?: "en" } => (parseLang(s["lang"]) === "en" ? { lang: "en" } : {}),
  head: ({ match }) => infoHead("terms", match.search.lang === "en" ? "en" : "he"),
  component: Page,
});

function Page() {
  const { lang } = Route.useSearch();
  return <LegalPage k="terms" lang={lang === "en" ? "en" : "he"} />;
}

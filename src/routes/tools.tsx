import { createFileRoute } from "@tanstack/react-router";
import { parseLang } from "@/data/legal";
import { growthHead } from "@/lib/growthHead";
import { ToolsPage, TOOLS_COPY } from "@/pages/ToolsPage";

export const Route = createFileRoute("/tools")({
  validateSearch: (s: Record<string, unknown>): { lang?: "en" } => (parseLang(s["lang"]) === "en" ? { lang: "en" } : {}),
  head: ({ match }) => {
    const lang = match.search.lang === "en" ? "en" : "he";
    const c = TOOLS_COPY[lang];
    return growthHead({ path: "/tools", lang, title: c.title, description: c.intro, home: c.home });
  },
  component: Page,
});

function Page() {
  const { lang } = Route.useSearch();
  return <ToolsPage lang={lang === "en" ? "en" : "he"} />;
}

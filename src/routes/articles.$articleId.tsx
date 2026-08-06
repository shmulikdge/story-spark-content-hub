import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArticleDetailPage } from "@/pages/ArticlesPage";
import { useSiteNav } from "@/lib/site-nav";

export const Route = createFileRoute("/articles/$articleId")({
  head: () => ({
    meta: [
      { title: "מאמר — פטבוטיק" },
      { name: "description", content: "מאמר מקצועי מצוות המומחים של פטבוטיק." },
      { property: "og:title", content: "מאמר — פטבוטיק" },
      { property: "og:description", content: "מאמר מקצועי מצוות המומחים של פטבוטיק." },
    ],
  }),
  component: ArticleRoute,
});

function ArticleRoute() {
  const { articleId } = Route.useParams();
  const navigate = useNavigate();
  const { onNavigate } = useSiteNav();
  return (
    <ArticleDetailPage
      articleId={articleId}
      onBack={() => void navigate({ to: "/articles" })}
      onNavigate={onNavigate}
    />
  );
}

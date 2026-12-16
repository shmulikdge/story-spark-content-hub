import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArticleDetailPage } from "@/pages/ArticlesPage";
import { getArticleById } from "@/data/articles";
import { articleHead } from "@/lib/seo";
import { useSiteNav } from "@/lib/site-nav";

export const Route = createFileRoute("/articles/$articleId")({
  head: ({ params }) => articleHead(getArticleById(params.articleId)),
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

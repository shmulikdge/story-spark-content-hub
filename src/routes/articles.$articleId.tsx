import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArticleDetailPage } from "@/pages/ArticlesPage";
import { supabase } from "@/integrations/supabase/client";
import { articleFromRow } from "@/hooks/usePublicContent";
import type { ArticleRecord } from "@/lib/content";
import { getArticleById } from "@/data/articles";
import { articleHead } from "@/lib/seo";
import { useSiteNav } from "@/lib/site-nav";

export const Route = createFileRoute("/articles/$articleId")({
  // נטען בשרת: קודם ממסד הנתונים (כך שעריכות מהניהול נכנסות ל-SEO), ואם אין, מהתוכן המובנה
  loader: async ({ params }) => {
    try {
      const id = params.articleId;
      const col = /^[0-9a-f-]{36}$/i.test(id) ? "id" : "legacy_id";
      const { data } = await supabase.from("articles").select("*").eq(col, id).eq("status", "published").maybeSingle();
      if (data) return articleFromRow(data as unknown as ArticleRecord);
    } catch { /* נופלים לתוכן המובנה */ }
    return getArticleById(params.articleId) ?? null;
  },
  head: ({ loaderData }) => articleHead(loaderData ?? undefined),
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

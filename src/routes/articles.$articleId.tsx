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
      const q = () => supabase.from("articles").select("*").eq("status", "published");
      let { data } = await q().filter("slug", "eq", id).maybeSingle();
      if (!data) ({ data } = await q().eq("legacy_id", id).maybeSingle());
      if (!data && /^[0-9a-f-]{36}$/i.test(id)) ({ data } = await q().eq("id", id).maybeSingle());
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

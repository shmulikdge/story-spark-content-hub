import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { fetchProducts } from "@/lib/products";
import { articles } from "@/data/articles";
import { SITE_URL } from "@/lib/site";
import { buildPinterestFeed, isHttpsImage, type FeedItem } from "@/lib/pinterestFeed";

const PRODUCT_LIMIT = 200;

export const Route = createFileRoute("/pinterest-feed.xml")({
  server: {
    handlers: {
      GET: async () => {
        const items: FeedItem[] = [];
        try {
          const all = (await fetchProducts()).filter((p) => p.isActive && isHttpsImage(p.imageUrl));
          all.sort((x, y) => (y.rating ?? 0) - (x.rating ?? 0) || y.createdAt.localeCompare(x.createdAt));
          for (const p of all.slice(0, PRODUCT_LIMIT)) items.push({ title: p.title, description: p.summaryHe || p.description || p.title, link: `${SITE_URL}/product/${p.id}`, image: p.imageUrl, date: p.createdAt });
        } catch { /* ממשיכים עם מה שיש */ }
        let articleItems: FeedItem[] = articles.map((a) => ({ title: a.titleHe, description: a.excerptHe, link: `${SITE_URL}/articles/${a.id}`, image: a.image, date: a.date }));
        try {
          const res = await supabase.from("articles").select("*").eq("status", "published").order("published_date", { ascending: false }).limit(500);
          const rows = res.data as unknown as { id: string; slug?: string | null; legacy_id?: string | null; title_he: string; excerpt_he?: string | null; image?: string | null; published_date?: string | null }[] | null;
          if (rows?.length) articleItems = rows.map((a) => ({ title: a.title_he, description: a.excerpt_he ?? a.title_he, link: `${SITE_URL}/articles/${a.slug || a.legacy_id || a.id}`, image: a.image ?? "", date: a.published_date ?? null }));
        } catch { /* נשארים עם המאמרים המובנים */ }
        const xml = buildPinterestFeed([...articleItems, ...items]);
        return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=3600, s-maxage=3600" } });
      },
    },
  },
});

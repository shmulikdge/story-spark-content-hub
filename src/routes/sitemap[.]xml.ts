import { SITE_URL } from "@/lib/site";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { videoCourses } from "@/data/videos";
import { articles } from "@/data/articles";
import { CATEGORIES, PETS } from "@/data/taxonomy";
import { BEST_OF } from "@/data/bestOf";
import { bestProducts } from "@/pages/BestPage";
import { fetchProducts } from "@/lib/products";

// /community הוא noindex (תוכן דמו), ולכן לא נכלל. רק כתובות קנוניות שניתנות לאינדוקס.
const PAGES = ["/", "/shop", "/articles", "/academy", "/services", "/quiz", "/about", "/faq", "/tools", "/bundles", "/contact", "/disclosure", "/privacy", "/terms", "/accessibility"];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const origin = SITE_URL;
        let productUrls: string[] = [];
        try {
          const { data } = await supabase.from("products").select("id,created_at").order("created_at", { ascending: false }).limit(5000);
          productUrls = (data ?? []).map((p) => `<url><loc>${origin}/product/${p.id}</loc>${p.created_at ? `<lastmod>${String(p.created_at).slice(0, 10)}</lastmod>` : ""}</url>`);
        } catch { /* אם המסד לא זמין, הסייטמאפ ממשיך בלי מוצרים */ }
        let articleUrls = articles.map((a) => `<url><loc>${origin}/articles/${a.id}</loc><lastmod>${a.date}</lastmod></url>`);
        try {
          const res = await supabase.from("articles").select("*").eq("status", "published").limit(5000);
          const data = res.data as unknown as { id: string; slug?: string | null; legacy_id?: string | null; published_date?: string | null }[] | null;
          if (data?.length) articleUrls = data.map((a) => `<url><loc>${origin}/articles/${a.slug || a.legacy_id || a.id}</loc>${a.published_date ? `<lastmod>${String(a.published_date).slice(0, 10)}</lastmod>` : ""}</url>`);
        } catch { /* נשארים עם התוכן המובנה */ }
        let academyUrls = videoCourses.map((v) => `<url><loc>${origin}/academy/${v.slug}</loc></url>`);
        try {
          const res = await supabase.from("videos").select("*").eq("status", "published").limit(2000);
          const data = res.data as unknown as { slug?: string | null; legacy_id?: string | null; updated_at?: string | null }[] | null;
          if (data?.length) academyUrls = data.filter((v) => v.slug || v.legacy_id).map((v) => `<url><loc>${origin}/academy/${v.slug || v.legacy_id}</loc>${v.updated_at ? `<lastmod>${String(v.updated_at).slice(0, 10)}</lastmod>` : ""}</url>`);
        } catch { /* נשארים עם התוכן המובנה */ }
        const shopUrls = [
          ...PETS.map((p) => `/shop?pet=${p.id}`),
          ...CATEGORIES.map((c) => `/shop?category=${c.id}`),
        ].map((u) => `<url><loc>${origin}${u}</loc></url>`);
        // דפי "הכי טוב ל..." נכנסים רק כשיש להם מוצרים (דף ריק הוא noindex)
        let bestUrls: string[] = [];
        try {
          const all = (await fetchProducts()).filter((p) => p.isActive);
          bestUrls = BEST_OF.filter((b) => bestProducts(all, b, 1).length > 0).map((b) => `<url><loc>${origin}/best/${b.slug}</loc></url>`);
        } catch { /* בלי דפי best אם המסד לא זמין */ }
        const urls = [
          ...bestUrls,
          ...shopUrls,
          ...productUrls,
          ...PAGES.map((p) => `<url><loc>${origin}${p}</loc></url>`),
          ...articleUrls,
          ...academyUrls,
        ];
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
        return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});

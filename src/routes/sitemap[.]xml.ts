import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { articles } from "@/data/articles";

const PAGES = ["/", "/shop", "/articles", "/academy", "/community", "/services", "/quiz"];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }: { request: Request }) => {
        const origin = new URL(request.url).origin;
        let productUrls: string[] = [];
        try {
          const { data } = await supabase.from("products").select("id,created_at").order("created_at", { ascending: false }).limit(5000);
          productUrls = (data ?? []).map((p) => `<url><loc>${origin}/product/${p.id}</loc><lastmod>${String(p.created_at).slice(0, 10)}</lastmod></url>`);
        } catch { /* אם המסד לא זמין, הסייטמאפ ממשיך בלי מוצרים */ }
        const urls = [
          ...productUrls,
          ...PAGES.map((p) => `<url><loc>${origin}${p}</loc></url>`),
          ...articles.map((a) => `<url><loc>${origin}/articles/${a.id}</loc><lastmod>${a.date}</lastmod></url>`),
        ];
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
        return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});

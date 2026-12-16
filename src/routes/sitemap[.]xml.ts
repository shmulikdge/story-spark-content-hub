import { createFileRoute } from "@tanstack/react-router";
import { articles } from "@/data/articles";

const PAGES = ["/", "/shop", "/articles", "/academy", "/community", "/services", "/quiz"];

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: ({ request }: { request: Request }) => {
        const origin = new URL(request.url).origin;
        const urls = [
          ...PAGES.map((p) => `<url><loc>${origin}${p}</loc></url>`),
          ...articles.map((a) => `<url><loc>${origin}/articles/${a.id}</loc><lastmod>${a.date}</lastmod></url>`),
        ];
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>`;
        return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
      },
    },
  },
});

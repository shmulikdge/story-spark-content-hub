import { absUrl } from "@/lib/site";
import { GTM_ID, analyticsHead } from "@/lib/analytics";
import type { ErrorComponentProps } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { useSiteNav } from "@/lib/site-nav";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-cream-50 px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-bold text-forest-800">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-forest-700">הדף לא נמצא</h2>
        <p className="mt-2 text-sm text-forest-500">הדף שחיפשתם אינו קיים או הועבר.</p>
        <div className="mt-6">
          <Link to="/" className="btn-primary">
            חזרה לדף הבית
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-cream-50 px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-forest-800">הדף לא נטען</h1>
        <p className="mt-2 text-sm text-forest-500">משהו השתבש. נסו לרענן או לחזור לדף הבית.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="btn-primary"
          >
            נסו שוב
          </button>
          <a href="/" className="btn-outline">
            לדף הבית
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "referrer", content: "strict-origin-when-cross-origin" },
      { name: "impact-site-verification", value: "05eadb9a-9ee0-464b-8f33-c67c64e4a16e" },
      { title: "Our Pet Path — מדריכים וציוד לחיות מחמד" },
      {
        name: "description",
        content: "מוצרים, מדריכים, אקדמיה ושירותים לבעלי חיות מחמד.",
      },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Our Pet Path" },
      { property: "og:locale", content: "he_IL" },
      ...analyticsHead().meta,
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: absUrl("/og-image.png") },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { name: "twitter:image", content: absUrl("/og-image.png") },
    ],
    scripts: [
      ...analyticsHead().scripts,
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Our Pet Path",
          alternateName: "ourpetpath.com",
          inLanguage: "he",
          description: "מוצרים, מדריכים, אקדמיה ושירותים לבעלי חיות מחמד.",
        }),
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Heebo:wght@300;400;500;600;700;800&display=swap",
      },
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="he" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {GTM_ID && (
          <noscript>
            <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} title="gtm" />
          </noscript>
        )}
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function SiteChrome() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { onNavigate } = useSiteNav();
  const bare = pathname.startsWith("/admin") || pathname.startsWith("/auth");

  const currentPage = pathname === "/" ? "home" : (pathname.split("/")[1] ?? "home");

  if (bare) {
    return (
      <div className="min-h-screen bg-cream-50">
        <Outlet />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-50 flex flex-col">
      <Header currentPage={currentPage} onNavigate={onNavigate} />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer onNavigate={onNavigate} />
    </div>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <SiteChrome />
      <Toaster dir="rtl" />
    </QueryClientProvider>
  );
}

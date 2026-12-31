import type { PageLang } from "@/data/legal";
import { langPath } from "@/lib/growthHead";

/** מעטפת דפי צמיחה דו-לשוניים: כותרת, החלפת שפה (he/en) ו-dir/lang על התוכן. */
export function GrowthShell({ path, lang, title, intro, children, wide }: { path: string; lang: PageLang; title: string; intro: string; children: React.ReactNode; wide?: boolean }) {
  const other: PageLang = lang === "en" ? "he" : "en";
  const dir = lang === "en" ? "ltr" : "rtl";
  return (
    <div className="pt-20 lg:pt-24 animate-fade-in">
      <div className="bg-gradient-to-b from-cream-200 to-cream-50 py-10 md:py-14">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center" dir={dir} lang={lang}>
          <h1 className="font-display text-3xl md:text-5xl font-bold text-forest-800">{title}</h1>
          <p className="text-forest-600 mt-3 leading-relaxed">{intro}</p>
          <div className="mt-4">
            <a href={langPath(path, other)} hrefLang={other} lang={other}
              className="rounded-full border border-forest-300 px-3 py-1 text-xs font-semibold text-forest-700 hover:bg-forest-100 transition-colors">
              {other === "en" ? "English" : "עברית"}
            </a>
          </div>
        </div>
      </div>
      <div className={`${wide ? "max-w-6xl" : "max-w-3xl"} mx-auto px-4 sm:px-6 py-10`} dir={dir} lang={lang}>{children}</div>
    </div>
  );
}

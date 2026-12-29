import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { CatalogToolbar, EmptyCatalog } from '@/components/catalog/CatalogToolbar';
import { NavA } from '@/components/site/NavA';
import { ChevronLeft, Clock, User, Calendar, Sparkles } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { usePublicArticles } from '@/hooks/usePublicContent';
import { StarRating } from '@/components/site/StarRating';
import { ArticleCover } from '@/components/site/ArticleCover';
import { PETS, getPet } from '@/data/taxonomy';
import { useState } from 'react';
import { RecommendedProducts } from '@/components/site/RecommendedProducts';
import { PersonalTip } from '@/components/site/PersonalTip';
import { ArticleBody } from '@/components/site/ArticleBody';
import { ArticleProducts } from '@/components/site/ArticleProducts';
import { AffiliateDisclosure } from '@/components/site/AffiliateDisclosure';

interface ArticlesPageProps {
  onNavigate: (page: string) => void;
}

export function ArticlesPage({ onNavigate }: ArticlesPageProps) {
  const { t, lang, dir } = useLang();
  const { articles } = usePublicArticles();
  const Back = dir === 'rtl' ? ChevronLeft : ChevronLeft;
  const search = useSearch({ from: '/articles/' });
  const navigate = useNavigate({ from: '/articles/' });
  const set = (patch: Partial<typeof search>) => navigate({ search: (prev: typeof search) => ({ ...prev, ...patch }), replace: true });
  const reset = () => navigate({ search: {}, replace: true });
  const pet = search.pet ?? 'all';
  const q = (search.q ?? '').toLowerCase();
  const matchesQ = (a: (typeof articles)[number]) => !q || `${a.titleHe} ${a.title} ${a.excerptHe} ${a.excerpt}`.toLowerCase().includes(q);
  const base = articles.filter(matchesQ);
  const inPet = pet === 'all' ? base : base.filter((a) => a.category === pet);
  const topics = [...new Set(inPet.map((a) => a.topic).filter((x): x is string => !!x))];
  const byTopic = search.topic ? inPet.filter((a) => a.topic === search.topic) : inPet;
  const shown = [...byTopic];
  if (search.sort === 'readtime') shown.sort((x, y) => x.readTime - y.readTime);
  if (search.sort === 'title') shown.sort((x, y) => x.titleHe.localeCompare(y.titleHe, 'he'));
  const petsWithArticles = PETS.filter((p) => articles.some((a) => a.category === p.id));
  const hasActive = !!(search.q || search.pet || search.topic || search.sort);

  return (
    <div className="pt-20 lg:pt-24 animate-fade-in">
      {/* Hero */}
      <div className="bg-gradient-to-b from-forest-900 to-forest-800 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-display text-4xl md:text-5xl font-700 text-cream-50">{t.home.articlesTitle}</h1>
          <p className="text-cream-300 mt-3">{t.home.articlesSub}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <CatalogToolbar
            search={search.q ?? ''}
            onSearch={(v) => set({ q: v.trim() || undefined })}
            searchPlaceholder="חיפוש מאמר..."
            searchLabel="חיפוש מאמרים"
            categoriesLabel="סינון לפי חיה"
            categories={[{ id: 'all', label: 'הכל', icon: 'all', count: base.length }, ...petsWithArticles.map((p) => ({ id: p.id, label: p.label, icon: p.id, count: base.filter((a) => a.category === p.id).length }))]}
            category={pet}
            onCategory={(id) => set({ pet: id, topic: undefined })}
            chipGroups={[{ key: 'topic', label: 'נושא', allLabel: 'כל הנושאים', value: search.topic, onChange: (id) => set({ topic: id }), options: topics.map((tp) => ({ id: tp, label: tp, count: inPet.filter((a) => a.topic === tp).length })) }]}
            sort={{ value: search.sort ?? 'default', onChange: (id) => set({ sort: id === 'default' ? undefined : (id as 'title' | 'readtime') }), options: [{ id: 'default', label: 'ברירת מחדל' }, { id: 'readtime', label: 'זמן קריאה: קצר לארוך' }, { id: 'title', label: 'שם (א-ת)' }] }}
            hasActiveFilters={hasActive}
            onReset={reset}
            resultCount={shown.length}
          />
        </div>
        {shown.length === 0 && <EmptyCatalog onReset={reset} />}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {shown.map((article, i) => (
            <NavA page={`article:${article.id}`} onGo={onNavigate} key={article.id} className="group glass-card rounded-2xl overflow-hidden text-start card-hover animate-fade-in-up flex flex-col"
              style={{ animationDelay: `${i * 0.1}s` }}>
              <div className="aspect-[16/9] overflow-hidden relative bg-cream-100">
                <ArticleCover article={article} className="transition-transform duration-500 group-hover:scale-110" />
                <span className="absolute top-3 start-3 tag-pill bg-forest-950/70 text-cream-100 backdrop-blur-sm">
                  {getPet(article.category)?.label ?? article.category}
                </span>
              </div>
              <div className="p-5 flex flex-col flex-1">
                <h3 className="font-display text-lg font-semibold text-forest-800 line-clamp-2 group-hover:text-forest-600 transition-colors">
                  {lang === 'he' ? article.titleHe : article.title}
                </h3>
                <p className="text-sm text-forest-500 mt-2 line-clamp-3 flex-1">
                  {lang === 'he' ? article.excerptHe : article.excerpt}
                </p>
                <div className="mt-4 flex items-center gap-3 text-xs text-forest-400">
                  <span className="flex items-center gap-1"><User size={12} /> {article.author}</span>
                  <span className="flex items-center gap-1"><Clock size={12} /> {article.readTime} {t.articles.minRead}</span>
                </div>
              </div>
            </NavA>
          ))}
        </div>
      </div>
    </div>
  );
}

interface ArticleDetailPageProps {
  articleId: string;
  onBack: () => void;
  onNavigate: (page: string) => void;
}

export function ArticleDetailPage({ articleId, onBack, onNavigate }: ArticleDetailPageProps) {
  const { t, lang, dir } = useLang();
  const { articles, isLoading } = usePublicArticles();
  const article = articles.find((a) => a.id === articleId);

  if (!article && isLoading) return <div className="pt-24 text-center text-forest-500">…</div>;
  if (!article) return <div className="pt-24 text-center">{t.articles.notFound}</div>;

  const Back = dir === 'rtl' ? ChevronLeft : ChevronLeft;
  const related = [...articles.filter((a) => a.id !== article.id && a.category === article.category), ...articles.filter((a) => a.id !== article.id && a.category !== article.category)].slice(0, 2);

  return (
    <div className="pt-20 lg:pt-24 animate-fade-in">
      {/* Hero */}
      <div className="relative h-64 md:h-80 overflow-hidden">
        <ArticleCover article={article} emojiSize="text-9xl" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 via-forest-900/50 to-transparent" />
        <div className="absolute bottom-0 inset-x-0 p-6 md:p-10">
          <div className="max-w-3xl mx-auto">
            <span className="tag-pill bg-terra-500 text-white mb-3">{getPet(article.category)?.label ?? article.category}</span>
            <h1 className="font-display text-2xl md:text-4xl font-700 text-cream-50 leading-tight">
              {lang === 'he' ? article.titleHe : article.title}
            </h1>
            <div className="mt-3 flex items-center gap-4 text-sm text-cream-200">
              <span className="flex items-center gap-1"><User size={14} /> {article.author}</span>
              <span className="flex items-center gap-1"><Calendar size={14} /> {article.date}</span>
              <span className="flex items-center gap-1"><Clock size={14} /> {article.readTime} {t.articles.minRead}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <button onClick={onBack} className="flex items-center gap-1 text-sm text-forest-500 hover:text-forest-700 transition-colors mb-8">
          <Back size={16} /> {t.articles.backToArticles}
        </button>

        {/* Excerpt */}
        <p className="text-lg text-forest-600 leading-relaxed font-medium mb-8 border-s-4 border-terra-500 ps-4">
          {lang === 'he' ? article.excerptHe : article.excerpt}
        </p>

        {/* Content sections */}
        <div className="space-y-8">
          {article.content.map((section, i) => {
            const heading = lang === 'he' ? (section.headingHe || section.heading) : section.heading;
            const body = lang === 'he' ? (section.bodyHe || section.body) : section.body;
            return (
              <section key={i} className={section.isCuratorsTouch ? 'glass-card rounded-2xl p-6 border-s-4 border-terra-500' : ''}>
                {section.isCuratorsTouch && (
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles size={18} className="text-terra-500" />
                    <span className="text-xs font-bold text-terra-600 uppercase tracking-wide">{t.articles.curatorsTouch}</span>
                  </div>
                )}
                <h2 className="font-display text-xl md:text-2xl font-semibold text-forest-800 mb-3">{heading}</h2>
                <ArticleBody text={body} />
              </section>
            );
          })}
        </div>

        {/* ציוד קשור בחנות */}
        {article.shopLinks && article.shopLinks.length > 0 && (
          <div className="mt-10 rounded-2xl bg-cream-50 border border-cream-200 p-5">
            <h3 className="font-display text-lg font-semibold text-forest-800 mb-3">ציוד שקשור למאמר</h3>
            <div className="flex flex-wrap gap-2">
              {article.shopLinks.map((l) => (
                <Link
                  key={`${l.category}-${l.sub ?? ''}-${l.label}`}
                  to="/shop"
                  search={{ pet: l.pet as 'dogs', category: l.category, ...(l.sub ? { sub: l.sub } : {}) }}
                  className="btn-outline text-sm py-2"
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
        )}

        <ArticleProducts ids={article.relatedProductIds} />
        {!article.relatedProductIds?.length && <RecommendedProducts pet={article.category} text={`${article.titleHe} ${article.excerptHe} ${article.topic ?? ''}`} shopLinks={article.shopLinks} />}

        {article.category === 'dogs' && (
          <div className="mt-10 rounded-2xl bg-forest-800 text-cream-50 p-6 text-center">
            <h3 className="font-display text-lg font-semibold mb-2">מחפשים מיטה נוחה לכלב?</h3>
            <p className="text-sm text-cream-200 mb-4">עשרות מיטות לכלבים, עם סינון לפי צבע, צורה וחומר.</p>
            <Link to="/shop" search={{ pet: 'dogs', category: 'beds' }} className="btn-accent text-sm">
              לצפייה במיטות לכלבים
            </Link>
          </div>
        )}

        {/* Share */}
        <div className="mt-10 pt-8 border-t border-cream-200 flex items-center justify-between">
          <p className="text-sm text-forest-500">{t.articles.publishedOn} {article.date}</p>
          <button className="btn-outline text-sm py-2">{t.articles.shareArticle}</button>
        </div>

        {article.personalTip && <PersonalTip text={article.personalTip} lang={lang} />}

        {/* Related */}
        {related.length > 0 && (
          <div className="mt-12">
            <h3 className="font-display text-xl font-semibold text-forest-800 mb-4">{t.articles.relatedArticles}</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              {related.map((rel) => (
                <NavA page={`article:${rel.id}`} onGo={onNavigate} key={rel.id} className="group flex gap-3 glass-card rounded-2xl overflow-hidden text-start card-hover p-2">
                  <div className="w-24 h-24 rounded-xl overflow-hidden flex-shrink-0">
                    <ArticleCover article={rel} className="transition-transform duration-500 group-hover:scale-110" emojiSize="text-5xl" />
                  </div>
                  <div className="flex flex-col justify-center">
                    <h4 className="font-display text-sm font-semibold text-forest-800 line-clamp-2 group-hover:text-forest-600">
                      {lang === 'he' ? rel.titleHe : rel.title}
                    </h4>
                    <span className="text-xs text-forest-400 mt-1">{rel.readTime} {t.articles.minRead}</span>
                  </div>
                </NavA>
              ))}
            </div>
          </div>
        )}
        <AffiliateDisclosure className="mt-10" />
      </div>
    </div>
  );
}

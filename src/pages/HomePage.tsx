import { ArrowRight, Sparkles, PlayCircle, ChevronLeft } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { PetTabs } from '@/components/catalog/PetTabs';
import { useProducts } from '@/hooks/useProducts';
import { usePublicArticles, usePublicVideos } from '@/hooks/usePublicContent';
import { initialCommunityPosts } from '@/data/services';
import { ProductGrid } from '@/components/site/ProductCard';
import { LivePoll } from '@/components/home/LivePoll';

interface HomePageProps {
  onNavigate: (page: string) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { products } = useProducts();
  const { articles } = usePublicArticles();
  const { videos: videoCourses } = usePublicVideos();
  const { t, lang, dir } = useLang();
  const Arrow = dir === 'rtl' ? ChevronLeft : ArrowRight;

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative min-h-[90vh] flex items-center overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0">
          <img
            src="https://images.pexels.com/photos/28171153/pexels-photo-28171153.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
            alt=""
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-l from-forest-950/80 via-forest-900/60 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-cream-50 via-transparent to-transparent" />
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-cream-50 text-sm font-medium mb-6 animate-fade-in-down">
              <Sparkles size={16} className="text-terra-400" />
              {t.home.heroBadge}
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-700 text-cream-50 leading-tight text-balance animate-fade-in-up">
              {t.home.heroTitle}
            </h1>
            <p className="mt-6 text-lg text-cream-200 leading-relaxed max-w-xl animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
              {t.home.heroSubtitle}
            </p>
            <div className="mt-8 flex flex-wrap gap-4 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
              <button onClick={() => onNavigate('shop')} className="btn-accent text-base">
                {t.home.heroCta}
                <Arrow size={18} />
              </button>
              <button onClick={() => onNavigate('quiz')} className="px-6 py-3 rounded-full bg-white/10 backdrop-blur-md border border-white/30 text-cream-50 font-semibold hover:bg-white/20 transition-all hover:-translate-y-0.5">
                {t.home.heroCtaSecondary}
              </button>
            </div>

          </div>
        </div>
      </section>

      {/* Pets */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-8">
          <h2 className="section-title">למי קונים היום?</h2>
          <p className="section-subtitle">בחרו חיה ועברו ישר לקטגוריות שלה</p>
        </div>
        <div className="flex justify-center [&>nav]:max-w-full">
          <PetTabs products={products} />
        </div>
      </section>

      {/* Newest products */}
      {products.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-end justify-between mb-8">
            <h2 className="section-title">חדשים בחנות</h2>
            <button onClick={() => onNavigate('shop')} className="btn-ghost text-sm">
              {t.home.viewAll} <Arrow size={16} />
            </button>
          </div>
          <ProductGrid products={products.slice(0, 8)} />
        </section>
      )}

      {/* Live Poll + Community Preview */}
      <section className="bg-gradient-to-b from-cream-100 to-cream-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Poll */}
            <div>
              <LivePoll />
            </div>

            {/* Community preview */}
            <div className="glass-card rounded-3xl p-6 md:p-8">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-xl font-semibold text-forest-800">{t.home.communityTitle}</h3>
                  <p className="text-sm text-forest-500">{t.home.communitySub}</p>
                </div>
                <button onClick={() => onNavigate('community')} className="btn-ghost text-sm">
                  {t.home.viewAll} <Arrow size={16} />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {initialCommunityPosts.slice(0, 4).map((post) => (
                  <div key={post.id} className="group relative aspect-square rounded-xl overflow-hidden cursor-pointer" onClick={() => onNavigate('community')}>
                    <img src={post.image} alt={post.petName} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                    <div className="absolute inset-0 bg-gradient-to-t from-forest-950/80 to-transparent" />
                    <div className="absolute bottom-0 inset-x-0 p-2">
                      <p className="text-xs font-bold text-cream-50">{post.petName}</p>
                      <p className="text-xs text-cream-300 truncate">{post.title}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button onClick={() => onNavigate('community')} className="btn-primary w-full mt-4 text-sm">
                {t.home.communityCta}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Articles Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="section-title">{t.home.articlesTitle}</h2>
            <p className="section-subtitle">{t.home.articlesSub}</p>
          </div>
          <button onClick={() => onNavigate('articles')} className="btn-ghost text-sm hidden sm:flex">
            {t.home.viewAll} <Arrow size={16} />
          </button>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {articles.map((article, i) => (
            <button
              key={article.id}
              onClick={() => onNavigate(`article:${article.id}`)}
              className="group glass-card rounded-2xl overflow-hidden text-start card-hover animate-fade-in-up"
              style={{ animationDelay: `${i * 0.1}s` }}
            >
              <div className="aspect-[16/9] overflow-hidden bg-cream-100">
                <img src={article.image} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
              </div>
              <div className="p-5">
                <span className="tag-pill bg-forest-100 text-forest-700 mb-2">{article.category}</span>
                <h3 className="font-display text-lg font-semibold text-forest-800 line-clamp-2 group-hover:text-forest-600 transition-colors">
                  {lang === 'he' ? article.titleHe : article.title}
                </h3>
                <p className="text-sm text-forest-500 mt-2 line-clamp-2">{lang === 'he' ? article.excerptHe : article.excerpt}</p>
                <div className="mt-3 flex items-center gap-3 text-xs text-forest-400">
                  <span>{article.author}</span>
                  <span>•</span>
                  <span>{article.readTime} {t.articles.minRead}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Academy Preview */}
      <section className="bg-forest-950 py-16 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <img src="https://images.pexels.com/photos/10914515/pexels-photo-10914515.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="" loading="lazy" decoding="async" width={940} height={650} className="w-full h-full object-cover" />
        </div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="font-display text-3xl md:text-4xl font-semibold text-cream-50">{t.home.academyTitle}</h2>
            <p className="text-cream-300 mt-2">{t.home.academySub}</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {videoCourses.slice(0, 3).map((course, i) => (
              <button
                key={course.id}
                onClick={() => onNavigate('academy')}
                className="group glass-card-dark rounded-2xl overflow-hidden text-start card-hover animate-fade-in-up"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="relative aspect-video overflow-hidden">
                  <img src={course.thumbnail} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-forest-950/40 flex items-center justify-center">
                    <PlayCircle className="text-cream-50 group-hover:scale-110 transition-transform" size={48} />
                  </div>
                  <span className="absolute top-3 end-3 tag-pill bg-forest-950/80 text-cream-100">{course.duration}</span>
                </div>
                <div className="p-4">
                  <h3 className="font-display text-base font-semibold text-cream-50 line-clamp-2">
                    {lang === 'he' ? course.titleHe : course.title}
                  </h3>
                  <p className="text-sm text-cream-300 mt-1 line-clamp-2">{lang === 'he' ? course.descriptionHe : course.description}</p>
                </div>
              </button>
            ))}
          </div>
          <div className="text-center mt-8">
            <button onClick={() => onNavigate('academy')} className="btn-accent">
              {t.home.academyCta} <Arrow size={18} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

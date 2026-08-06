import { ArrowRight, Sparkles, Star, Users, BookOpen, Package, PlayCircle, ChevronLeft } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { categories } from '@/data/categories';
import { articles } from '@/data/articles';
import { videoCourses } from '@/data/videos';
import { initialCommunityPosts } from '@/data/services';
import { ProductCard } from '@/components/site/ProductCard';
import { LivePoll } from '@/components/home/LivePoll';
import { StarRating } from '@/components/site/StarRating';
import type { Product } from '@/types';

interface HomePageProps {
  onNavigate: (page: string) => void;
  onViewProduct: (product: Product) => void;
  products: Product[];
}

export function HomePage({ onNavigate, onViewProduct, products }: HomePageProps) {
  const { t, lang, dir } = useLang();
  const featured = products.filter((p) => p.featured);
  const trending = products.filter((p) => p.trending);
  const Arrow = dir === 'rtl' ? ChevronLeft : ArrowRight;

  const stats = [
    { icon: Package, value: '500+', label: t.home.statsProducts },
    { icon: BookOpen, value: '50+', label: t.home.statsArticles },
    { icon: Users, value: '12K+', label: t.home.statsMembers },
    { icon: Star, value: '4.8', label: t.home.statsRating },
  ];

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
          <div className="absolute inset-0 bg-gradient-to-r from-forest-950/80 via-forest-900/60 to-transparent" />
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
              <button onClick={() => onNavigate('shop:bath-grooming')} className="btn-accent text-base">
                {t.home.heroCta}
                <Arrow size={18} />
              </button>
              <button onClick={() => onNavigate('quiz')} className="px-6 py-3 rounded-full bg-white/10 backdrop-blur-md border border-white/30 text-cream-50 font-semibold hover:bg-white/20 transition-all hover:-translate-y-0.5">
                {t.home.heroCtaSecondary}
              </button>
            </div>

            {/* Stats */}
            <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-4 animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
              {stats.map((stat, i) => {
                const Icon = stat.icon;
                return (
                  <div key={i} className="glass-card-dark rounded-2xl p-4">
                    <Icon className="text-terra-400 mb-2" size={20} />
                    <p className="font-display text-2xl font-700 text-cream-50">{stat.value}</p>
                    <p className="text-xs text-cream-300">{stat.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-10">
          <h2 className="section-title">{t.home.shopByCategory}</h2>
          <p className="section-subtitle">{t.home.shopByCategorySub}</p>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.map((cat, i) => (
            <button
              key={cat.id}
              onClick={() => onNavigate(`shop:${cat.id}`)}
              className="group relative aspect-[3/4] rounded-2xl overflow-hidden card-hover animate-fade-in-up"
              style={{ animationDelay: `${i * 0.05}s` }}
            >
              <img src={cat.image} alt={cat.emoji} loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-950/80 via-forest-900/20 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-4 text-center">
                <span className="text-3xl block mb-1">{cat.emoji}</span>
                <h3 className="font-display text-sm font-semibold text-cream-50">
                  {t.catLabel(cat.id)}
                </h3>
                <p className="text-xs text-cream-300 mt-0.5">{cat.subcategories.length} {t.misc.subcategories}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="section-title">{t.home.featuredProducts}</h2>
            <p className="section-subtitle">{t.home.featuredProductsSub}</p>
          </div>
          <button onClick={() => onNavigate('shop:dogs')} className="btn-ghost text-sm hidden sm:flex">
            {t.home.viewAll} <Arrow size={16} />
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featured.slice(0, 4).map((product, i) => (
            <div key={product.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 0.08}s` }}>
              <ProductCard product={product} onView={onViewProduct} />
            </div>
          ))}
        </div>
      </section>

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
                    <div className="absolute bottom-0 left-0 right-0 p-2">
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
              <div className="aspect-[16/10] overflow-hidden">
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
          <img src="https://images.pexels.com/photos/10914515/pexels-photo-10914515.jpeg?auto=compress&cs=tinysrgb&h=650&w=940" alt="" className="w-full h-full object-cover" />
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

      {/* Trending strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="section-title">{t.misc.trending}</h2>
            <p className="section-subtitle">{t.home.featuredProductsSub}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {trending.map((product, i) => (
            <div key={product.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 0.08}s` }}>
              <ProductCard product={product} onView={onViewProduct} />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

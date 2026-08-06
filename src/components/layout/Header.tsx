import { useState, useEffect, useRef } from 'react';
import {
  Menu, X, Search, Globe, ShoppingCart, ChevronDown,
  Dog, Cat, Fish, Bird, Rabbit, Home as HomeIcon,
  BookOpen, Users, Video, Briefcase, HelpCircle, Shield,
  ShowerHead, BedDouble,
} from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { categories } from '@/data/categories';

interface HeaderProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  cartCount: number;
}

export function Header({ currentPage, onNavigate, cartCount }: HeaderProps) {
  const { lang, t, toggleLang, dir } = useLang();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const shopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (shopRef.current && !shopRef.current.contains(e.target as Node)) setShopOpen(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const navItems = [
    { id: 'home', label: t.nav.home, icon: HomeIcon },
    { id: 'articles', label: t.nav.articles, icon: BookOpen },
    { id: 'community', label: t.nav.community, icon: Users },
    { id: 'academy', label: t.nav.academy, icon: Video },
    { id: 'services', label: t.nav.services, icon: Briefcase },
    { id: 'quiz', label: t.nav.quiz, icon: HelpCircle },
    { id: 'admin', label: t.nav.admin, icon: Shield },
  ];

  const catIcons: Record<string, typeof Dog> = {
    'bath-grooming': ShowerHead, 'beds-furniture': BedDouble,
  };

  const handleNav = (page: string) => {
    onNavigate(page);
    setMobileOpen(false);
    setShopOpen(false);
    setSearchOpen(false);
  };

  return (
    <>
      <header className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        scrolled ? 'bg-cream-50/90 backdrop-blur-lg shadow-lg' : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            {/* Logo */}
            <button onClick={() => handleNav('home')} className="flex items-center gap-2 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-forest-500 to-forest-700 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                <Dog className="text-cream-50" size={22} />
              </div>
              <span className={`font-display text-xl font-700 ${scrolled ? 'text-forest-800' : 'text-forest-800'} hidden sm:block`}>
                Pet<span className="text-terra-500">Boutique</span>
              </span>
            </button>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-1">
              {/* Shop dropdown */}
              <div ref={shopRef} className="relative">
                <button
                  onClick={() => setShopOpen(!shopOpen)}
                  className={`px-3 py-2 rounded-full text-sm font-semibold transition-colors flex items-center gap-1 ${
                    currentPage.startsWith('shop') ? 'text-forest-700 bg-forest-50' : 'text-forest-600 hover:text-forest-800 hover:bg-forest-50'
                  }`}
                >
                  {t.nav.shop}
                  <ChevronDown size={14} className={`transition-transform ${shopOpen ? 'rotate-180' : ''}`} />
                </button>
                {shopOpen && (
                  <div className="absolute top-full mt-2 w-72 rounded-2xl bg-cream-50 shadow-2xl border border-cream-200 overflow-hidden animate-scale-in">
                    {categories.map((cat) => {
                      const Icon = catIcons[cat.id] || Dog;
                      return (
                        <button
                          key={cat.id}
                          onClick={() => handleNav(`shop:${cat.id}`)}
                          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-forest-50 transition-colors text-start"
                        >
                          <div className="w-9 h-9 rounded-lg bg-forest-100 flex items-center justify-center">
                            <Icon size={18} className="text-forest-600" />
                          </div>
                          <div>
                            <span className="text-sm font-semibold text-forest-800 block">
                              {cat.emoji} {t.catLabel(cat.id)}
                            </span>
                            <span className="text-xs text-forest-400">{cat.subcategories.length} {t.misc.subcategories}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {navItems.map((item) => {
                const Icon = item.icon;
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`px-3 py-2 rounded-full text-sm font-semibold transition-all ${
                      active
                        ? 'bg-forest-600 text-cream-50 shadow-md'
                        : 'text-forest-600 hover:text-forest-800 hover:bg-forest-50'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            {/* Right actions */}
            <div className="flex items-center gap-1 sm:gap-2">
              <button
                onClick={() => setSearchOpen(!searchOpen)}
                className="p-2 rounded-full text-forest-600 hover:bg-forest-50 transition-colors"
                aria-label={t.nav.search}
              >
                <Search size={20} />
              </button>

              <button
                onClick={toggleLang}
                className="px-3 py-2 rounded-full text-sm font-semibold text-forest-600 hover:bg-forest-50 transition-colors flex items-center gap-1.5"
              >
                <Globe size={18} />
                <span>{lang === 'en' ? 'עב' : 'EN'}</span>
              </button>

              <button
                className="p-2 rounded-full text-forest-600 hover:bg-forest-50 transition-colors relative"
                aria-label={t.nav.cart}
              >
                <ShoppingCart size={20} />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -end-1 w-5 h-5 rounded-full bg-terra-500 text-white text-xs font-bold flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="lg:hidden p-2 rounded-full text-forest-600 hover:bg-forest-50 transition-colors"
                aria-label={t.misc.menu}
              >
                {mobileOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </div>

          {/* Search bar */}
          {searchOpen && (
            <div className="pb-4 animate-fade-in-down">
              <div className="relative">
                <Search className="absolute top-1/2 -translate-y-1/2 start-4 text-forest-400" size={18} />
                <input
                  type="text"
                  placeholder={t.nav.searchPlaceholder}
                  autoFocus
                  className="w-full ps-12 pe-4 py-3 rounded-full border border-cream-300 bg-white/80 text-forest-900 placeholder:text-forest-400 focus:outline-none focus:ring-2 focus:ring-forest-400"
                />
              </div>
            </div>
          )}
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="lg:hidden bg-cream-50/95 backdrop-blur-lg border-t border-cream-200 animate-fade-in-down">
            <div className="px-4 py-4 space-y-1">
              <div className="pb-2">
                <p className="text-xs font-bold text-forest-400 uppercase tracking-wide px-3 mb-1">{t.nav.shop}</p>
                {categories.map((cat) => {
                  const Icon = catIcons[cat.id] || Dog;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => handleNav(`shop:${cat.id}`)}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-forest-50 transition-colors text-start"
                    >
                      <Icon size={18} className="text-forest-600" />
                      <span className="text-sm font-semibold text-forest-800">
                        {cat.emoji} {t.catLabel(cat.id)}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="pt-2 border-t border-cream-200">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-start ${
                        currentPage === item.id ? 'bg-forest-600 text-cream-50' : 'hover:bg-forest-50 text-forest-700'
                      }`}
                    >
                      <Icon size={18} />
                      <span className="text-sm font-semibold">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}

import { LanguageSwitcher } from './LanguageSwitcher';
import { useState, useEffect, useRef } from 'react';
import {
  Menu, X, Search, ChevronDown, Dog, Home as HomeIcon,
  BookOpen, Users, Video, Briefcase, HelpCircle,
} from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { PETS } from '@/data/taxonomy';

interface HeaderProps {
  currentPage: string;
  onNavigate: (page: string) => void;
}

export function Header({ currentPage, onNavigate }: HeaderProps) {
  const { t } = useLang();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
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
  ];

  const handleNav = (page: string) => {
    onNavigate(page);
    setMobileOpen(false);
    setShopOpen(false);
  };

  return (
    <>
      <header className={`fixed top-0 inset-x-0 z-40 transition-all duration-300 ${
        scrolled || currentPage !== 'home' ? 'bg-cream-50/90 backdrop-blur-lg shadow-lg' : 'bg-cream-50/80 backdrop-blur-md'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            {/* Logo */}
            <button onClick={() => handleNav('home')} className="flex items-center gap-2 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-forest-500 to-forest-700 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                <Dog className="text-cream-50" size={22} />
              </div>
              <span dir="ltr" className="font-display text-xl font-bold text-forest-800 hidden sm:block">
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
                    {PETS.map((pet) => (
                      <button
                        key={pet.id}
                        onClick={() => handleNav(`shop:${pet.id}`)}
                        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-forest-50 transition-colors text-start"
                      >
                        <span className="text-xl" aria-hidden>{pet.emoji}</span>
                        <span className="text-sm font-semibold text-forest-800">{pet.label}</span>
                      </button>
                    ))}
                    <button
                      onClick={() => handleNav('shop')}
                      className="w-full px-4 py-3 border-t border-cream-200 text-sm font-semibold text-terra-600 hover:bg-forest-50 text-start"
                    >
                      לכל המוצרים
                    </button>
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
              <LanguageSwitcher />
              <button
                onClick={() => handleNav('shop')}
                className="p-2 rounded-full text-forest-600 hover:bg-forest-50 transition-colors"
                aria-label="חיפוש מוצרים"
              >
                <Search size={20} />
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

        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="lg:hidden max-h-[calc(100dvh-4rem)] overflow-y-auto bg-cream-50/95 backdrop-blur-lg border-t border-cream-200 animate-fade-in-down">
            <div className="px-4 py-4 space-y-1">
              <div className="pb-2">
                <p className="text-xs font-bold text-forest-400 uppercase tracking-wide px-3 mb-1">{t.nav.shop}</p>
                {[...PETS, { id: '', label: 'לכל המוצרים', emoji: '🐾' }].map((pet) => (
                  <button
                    key={pet.id}
                    onClick={() => handleNav(pet.id ? `shop:${pet.id}` : 'shop')}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-forest-50 transition-colors text-start"
                  >
                    <span aria-hidden>{pet.emoji}</span>
                    <span className="text-sm font-semibold text-forest-800">{pet.label}</span>
                  </button>
                ))}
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

import { LanguageSwitcher } from './LanguageSwitcher';
import { useState, useEffect, useRef } from 'react';
import {
  Menu, X, Search, ChevronDown, Home as HomeIcon,
  BookOpen, Users, Video, Briefcase, HelpCircle,
} from 'lucide-react';
import { PetIcon } from '@/components/site/PetIcon';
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
        scrolled || currentPage !== 'home' ? 'bg-cream-50/90 backdrop-blur-lg shadow-[0_1px_0_0_rgba(0,0,0,0.06)]' : 'bg-cream-50/80 backdrop-blur-md'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-20">
            {/* Logo */}
            <button onClick={() => handleNav('home')} className="flex items-center gap-2 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500 focus-visible:ring-offset-2 focus-visible:ring-offset-cream-50 rounded-lg">
              <img
                src="/logo.png"
                alt="Our Pet Path"
                width={622}
                height={514}
                className="h-[3.25rem] lg:h-[4.5rem] w-auto transition-transform group-hover:scale-105"
              />
            </button>

            {/* Desktop Nav */}
            <nav className="hidden lg:flex items-center gap-1">
              {/* Shop dropdown */}
              <div ref={shopRef} className="relative">
                <button
                  onClick={() => setShopOpen(!shopOpen)}
                  aria-haspopup="menu" aria-expanded={shopOpen}
                  className={`cursor-pointer px-3 py-2 rounded-full text-sm font-semibold tracking-wide transition-all duration-200 flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500 focus-visible:ring-offset-2 focus-visible:ring-offset-cream-50 ${
                    currentPage.startsWith('shop') ? 'text-forest-700 bg-forest-50' : 'text-forest-600 hover:text-forest-800 hover:bg-forest-50'
                  }`}
                >
                  {t.nav.shop}
                  <ChevronDown size={14} strokeWidth={1.75} className={`transition-transform duration-200 ${shopOpen ? 'rotate-180' : ''}`} />
                </button>
                <div
                  role="menu"
                  aria-hidden={!shopOpen}
                  className={`absolute top-full mt-3 w-72 origin-top rounded-xl bg-cream-50/95 backdrop-blur-xl border border-cream-200/80 shadow-[0_12px_40px_-12px_rgba(30,50,40,0.25)] overflow-hidden transition-all duration-200 ease-out ${
                    shopOpen ? 'opacity-100 translate-y-0 visible' : 'opacity-0 -translate-y-2 invisible pointer-events-none'
                  }`}
                >
                  <p className="px-5 pt-4 pb-2 text-[11px] font-semibold tracking-[0.14em] text-forest-400">קנו לפי חיה</p>
                  {PETS.map((pet) => (
                    <button
                      key={pet.id}
                      role="menuitem"
                      tabIndex={shopOpen ? 0 : -1}
                      onClick={() => handleNav(`shop:${pet.id}`)}
                      className="group w-full flex items-center gap-3 px-5 py-2.5 cursor-pointer text-start transition-colors duration-150 hover:bg-forest-50 focus-visible:bg-forest-50 focus-visible:outline-none"
                    >
                      <PetIcon id={pet.id} size={18} className="text-forest-500 group-hover:text-terra-600 transition-colors" />
                      <span className="text-sm font-medium text-forest-800">{pet.label}</span>
                    </button>
                  ))}
                  <button
                    role="menuitem"
                    tabIndex={shopOpen ? 0 : -1}
                    onClick={() => handleNav('shop')}
                    className="mt-1 w-full px-5 py-3 border-t border-cream-200 cursor-pointer text-sm font-semibold text-terra-600 hover:bg-forest-50 focus-visible:bg-forest-50 focus-visible:outline-none transition-colors text-start"
                  >
                    לכל המוצרים
                  </button>
                </div>
              </div>

              {navItems.map((item) => {
                const Icon = item.icon;
                const active = currentPage === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`cursor-pointer px-3 py-2 rounded-full text-sm font-semibold tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500 focus-visible:ring-offset-2 focus-visible:ring-offset-cream-50 ${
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
                className="cursor-pointer p-2 rounded-full text-forest-600 hover:bg-forest-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500 focus-visible:ring-offset-2 focus-visible:ring-offset-cream-50"
                aria-label="חיפוש מוצרים"
              >
                <Search size={20} strokeWidth={1.5} />
              </button>

              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="cursor-pointer lg:hidden p-2 rounded-full text-forest-600 hover:bg-forest-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500 focus-visible:ring-offset-2 focus-visible:ring-offset-cream-50" aria-expanded={mobileOpen}
                aria-label={t.misc.menu}
              >
                {mobileOpen ? <X size={22} strokeWidth={1.5} /> : <Menu size={22} strokeWidth={1.5} />}
              </button>
            </div>
          </div>

        </div>

        {/* Mobile menu */}
        <div aria-hidden={!mobileOpen} className={`lg:hidden overflow-y-auto bg-cream-50/95 backdrop-blur-xl border-t transition-all duration-300 ease-out ${mobileOpen ? 'max-h-[calc(100dvh-4rem)] opacity-100 border-cream-200' : 'max-h-0 opacity-0 pointer-events-none border-transparent'}`}>
            <div className="px-4 py-4 space-y-1">
              <div className="pb-2">
                <p className="text-xs font-bold text-forest-400 uppercase tracking-wide px-3 mb-1">{t.nav.shop}</p>
                {[...PETS, { id: '', label: 'לכל המוצרים' }].map((pet) => (
                  <button
                    key={pet.id}
                    onClick={() => handleNav(pet.id ? `shop:${pet.id}` : 'shop')}
                    tabIndex={mobileOpen ? 0 : -1}
                    className="w-full cursor-pointer flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-forest-50 active:bg-forest-100 transition-colors text-start"
                  >
                    <PetIcon id={pet.id} size={18} className="text-forest-500" />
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
                      tabIndex={mobileOpen ? 0 : -1}
                      className={`w-full cursor-pointer flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-start ${
                        currentPage === item.id ? 'bg-forest-600 text-cream-50' : 'hover:bg-forest-50 text-forest-700'
                      }`}
                    >
                      <Icon size={18} strokeWidth={1.5} />
                      <span className="text-sm font-semibold">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
      </header>
    </>
  );
}

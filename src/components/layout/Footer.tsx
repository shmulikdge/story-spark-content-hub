import { Dog, Mail, Instagram, Facebook, Twitter, Youtube } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { categories } from '@/data/categories';

interface FooterProps {
  onNavigate: (page: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { t, lang } = useLang();

  return (
    <footer className="bg-forest-950 text-cream-100 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-forest-500 to-forest-700 flex items-center justify-center">
                <Dog className="text-cream-50" size={22} />
              </div>
              <span className="font-display text-xl font-700">
                Pet<span className="text-terra-400">Boutique</span>
              </span>
            </div>
            <p className="text-sm text-cream-300 leading-relaxed mb-4">{t.footer.tagline}</p>
            <div className="flex gap-2">
              {[Instagram, Facebook, Twitter, Youtube].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="w-9 h-9 rounded-full bg-forest-800 hover:bg-terra-500 flex items-center justify-center transition-colors"
                  onClick={(e) => e.preventDefault()}
                >
                  <Icon size={16} />
                </a>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div>
            <h4 className="font-display font-semibold mb-4">{t.footer.categories}</h4>
            <ul className="space-y-2">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    onClick={() => onNavigate(`shop:${cat.id}`)}
                    className="text-sm text-cream-300 hover:text-terra-400 transition-colors"
                  >
                    {cat.emoji} {t.catLabel(cat.id)}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-display font-semibold mb-4">{t.footer.quickLinks}</h4>
            <ul className="space-y-2">
              {[
                { id: 'articles', label: t.nav.articles },
                { id: 'community', label: t.nav.community },
                { id: 'academy', label: t.nav.academy },
                { id: 'services', label: t.nav.services },
                { id: 'quiz', label: t.nav.quiz },
              ].map((link) => (
                <li key={link.id}>
                  <button
                    onClick={() => onNavigate(link.id)}
                    className="text-sm text-cream-300 hover:text-terra-400 transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h4 className="font-display font-semibold mb-4">{t.footer.newsletter}</h4>
            <p className="text-sm text-cream-300 mb-4">{t.footer.newsletterSub}</p>
            <form className="flex gap-2" onSubmit={(e) => e.preventDefault()}>
              <div className="flex-1 relative">
                <Mail className="absolute top-1/2 -translate-y-1/2 start-3 text-forest-400" size={16} />
                <input
                  type="email"
                  placeholder={t.footer.emailPlaceholder}
                  className="w-full ps-10 pe-3 py-2.5 rounded-full bg-forest-800 text-cream-100 placeholder:text-cream-400 text-sm focus:outline-none focus:ring-2 focus:ring-terra-400 border border-forest-700"
                />
              </div>
              <button className="px-4 py-2.5 rounded-full bg-terra-500 hover:bg-terra-600 text-white text-sm font-semibold transition-colors whitespace-nowrap">
                {t.footer.subscribe}
              </button>
            </form>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t border-forest-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-cream-400">
            © {new Date().getFullYear()} PetBoutique. {t.footer.rights}
          </p>
          <div className="flex gap-4">
            <button className="text-xs text-cream-400 hover:text-terra-400 transition-colors">{t.footer.privacy}</button>
            <button className="text-xs text-cream-400 hover:text-terra-400 transition-colors">{t.footer.terms}</button>
            <button className="text-xs text-cream-400 hover:text-terra-400 transition-colors">{t.footer.shipping}</button>
          </div>
        </div>
      </div>
    </footer>
  );
}

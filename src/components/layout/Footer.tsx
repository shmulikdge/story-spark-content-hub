import { Dog } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { PETS } from '@/data/taxonomy';

interface FooterProps {
  onNavigate: (page: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { t } = useLang();

  return (
    <footer className="bg-forest-950 text-cream-100 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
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
          </div>

          {/* Categories */}
          <div>
            <h4 className="font-display font-semibold mb-4">{t.footer.categories}</h4>
            <ul className="space-y-2">
              {PETS.map((pet) => (
                <li key={pet.id}>
                  <button
                    onClick={() => onNavigate(`shop:${pet.id}`)}
                    className="text-sm text-cream-300 hover:text-terra-400 transition-colors"
                  >
                    {pet.emoji} {pet.label}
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

        </div>

        <div className="mt-10 pt-8 border-t border-forest-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-cream-400">
            © {new Date().getFullYear()} PetBoutique. {t.footer.rights}
          </p>
          <p className="text-xs text-cream-400">
            האתר משתתף בתוכנית השותפים של AliExpress, וייתכן שנקבל עמלה על רכישה דרך הקישורים.
          </p>
        </div>
      </div>
    </footer>
  );
}

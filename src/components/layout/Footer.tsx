import { BEST_OF } from '@/data/bestOf';
import { useLang } from '@/i18n/LanguageContext';
import { PETS } from '@/data/taxonomy';
import { NavA } from '@/components/site/NavA';
import { PetIcon } from '@/components/site/PetIcon';
import { UI } from '@/data/legal';
import { openConsentSettings } from '@/lib/consent';

interface FooterProps {
  onNavigate: (page: string) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { t } = useLang();

  return (
    <footer className="bg-forest-950 text-cream-100 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="inline-flex rounded-2xl bg-cream-50 p-3">
                <img src="/logo.png" alt="Our Pet Path" width={622} height={514} loading="lazy" className="h-20 w-auto" />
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
                  <NavA page={`shop:${pet.id}`} onGo={onNavigate} className="text-sm text-cream-300 hover:text-terra-400 transition-colors">
                    <span className="inline-flex items-center gap-2"><PetIcon id={pet.id} size={14} />{pet.label}</span>
                  </NavA>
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
                  <NavA page={link.id} onGo={onNavigate} className="text-sm text-cream-300 hover:text-terra-400 transition-colors">
                    {link.label}
                  </NavA>
                </li>
              ))}
            </ul>
          </div>

          {/* Info & Support / Legal */}
          <div className="grid grid-cols-2 gap-6 sm:col-span-2 lg:col-span-1 lg:grid-cols-1">
            {[
              { title: 'כלים ומדריכי קנייה', links: [['tools', 'מחשבוני חיות מחמד'], ['bundles', 'ערכות מוכנות'], ...BEST_OF.map((b) => [`best:${b.slug}`, b.he.title] as [string, string])] },
              { title: UI.he.footer.support, links: [['about', UI.he.footer.about], ['faq', UI.he.footer.faq], ['contact', UI.he.footer.contact]] },
              { title: UI.he.footer.legal, links: [['disclosure', UI.he.footer.disclosure], ['privacy', UI.he.footer.privacy], ['terms', UI.he.footer.terms], ['accessibility', UI.he.footer.accessibility]] },
            ].map((col) => (
              <div key={col.title}>
                <h4 className="font-display font-semibold mb-3">{col.title}</h4>
                <ul className="space-y-2">
                  {col.links.map(([id, label]) => (
                    <li key={id}>
                      <NavA page={id!} onGo={onNavigate} className="text-sm text-cream-300 hover:text-terra-400 transition-colors">{label}</NavA>
                    </li>
                  ))}
                  {col.title === UI.he.footer.legal && (
                    <li>
                      <button type="button" onClick={openConsentSettings} className="text-sm text-cream-300 hover:text-terra-400 transition-colors underline-offset-2 hover:underline">{UI.he.footer.cookies}</button>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>

        </div>

        <div className="mt-10 pt-8 border-t border-forest-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-cream-400">
            © {new Date().getFullYear()} Our Pet Path. {t.footer.rights}
          </p>
          <p className="text-xs text-cream-400" data-testid="footer-disclosure">
            {UI.he.footerLine}{' '}
            <NavA page="disclosure" onGo={onNavigate} className="underline hover:text-terra-400">{UI.he.footer.disclosure}</NavA>
          </p>
        </div>
      </div>
    </footer>
  );
}

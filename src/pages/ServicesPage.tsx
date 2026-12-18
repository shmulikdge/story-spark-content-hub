import { Shield, Footprints, Home as HomeIcon, Check, Star, ArrowRight } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { partnerServices } from '@/data/services';

export function ServicesPage() {
  const { t, lang, dir } = useLang();

  const icons: Record<string, typeof Shield> = {
    shield: Shield,
    footprints: Footprints,
    home: HomeIcon,
  };

  return (
    <div className="pt-20 lg:pt-24 animate-fade-in">
      {/* Hero */}
      <div className="bg-gradient-to-b from-cream-200 to-cream-50 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="font-display text-4xl md:text-5xl font-700 text-forest-800">{t.services.title}</h1>
          <p className="text-forest-500 mt-3">{t.services.subtitle}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="space-y-8">
          {partnerServices.map((service, i) => {
            const Icon = icons[service.icon] || Shield;
            const title = t.services[service.titleKey];
            const description = t.services[service.descriptionKey];

            return (
              <div
                key={service.id}
                className={`glass-card rounded-3xl overflow-hidden card-hover animate-fade-in-up ${i % 2 === 0 ? '' : 'lg:flex-row-reverse'}`}
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="grid lg:grid-cols-2 gap-0">
                  {/* Image */}
                  <div className="relative aspect-[16/10] lg:aspect-auto overflow-hidden">
                    <img src={service.image} alt="" loading="lazy" className="w-full h-full object-cover" />
                    <div className="absolute top-4 start-4 flex items-center gap-2">
                      <span className="tag-pill bg-success-500 text-white">
                        <Check size={12} /> {t.services.partnerBadge}
                      </span>
                    </div>
                    <div className="absolute bottom-4 end-4 glass-card-dark rounded-full px-3 py-1.5 flex items-center gap-1">
                      <Star size={14} className="text-terra-400" fill="currentColor" />
                      <span className="text-sm font-bold text-cream-50">{service.rating}</span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-6 md:p-8 flex flex-col justify-center">
                    <div className="w-12 h-12 rounded-2xl bg-forest-100 flex items-center justify-center mb-4">
                      <Icon className="text-forest-600" size={24} />
                    </div>
                    <h2 className="font-display text-2xl font-700 text-forest-800">{title}</h2>
                    <p className="text-forest-600 mt-2 leading-relaxed">{description}</p>

                    <ul className="mt-4 space-y-2">
                      {service.features.map((feature, fi) => (
                        <li key={fi} className="flex items-start gap-2 text-sm text-forest-700">
                          <Check size={16} className="text-success-600 flex-shrink-0 mt-0.5" />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    <div className="mt-6 flex flex-wrap gap-3">
                      <a
                        href={service.ctaUrl}
                        target="_blank"
                        rel="sponsored noopener noreferrer"
                        className="btn-primary"
                      >
                        {t.services.getQuote}
                        <ArrowRight size={16} className={dir === 'rtl' ? 'rotate-180' : ''} />
                      </a>
                      <button className="btn-outline">
                        {t.services.learnMore}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Disclaimer */}
        <div className="mt-12 text-center">
          <p className="text-sm text-forest-400 max-w-2xl mx-auto">
            {lang === 'he'
              ? 'שירותים אלו מוצעים על ידי שותפים צד-שלישיים. אנו עשויים לקבל עמלה על הפניות.'
              : 'These services are offered by third-party partners. We may receive a commission on referrals.'}
          </p>
        </div>
      </div>
    </div>
  );
}

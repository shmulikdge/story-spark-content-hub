import { useLang } from '@/i18n/LanguageContext';

const TEXT = {
  he: 'גילוי נאות: חלק מהקישורים באתר הם קישורי שותפים, ואנו עשויים לקבל עמלה קטנה על רכישה דרכם — ללא עלות נוספת עבורך.',
  en: 'Disclosure: Some links on this site are affiliate links, and we may earn a small commission at no extra cost to you.',
} as const;

/** שורת גילוי נאות קצרה בתחתית עמודי מאמר ומוצר. מיושרת לימין בעברית (ולתחילת השורה באנגלית). */
export function AffiliateDisclosure({ className = '' }: { className?: string }) {
  const { lang } = useLang();
  const english = lang === 'en';
  return (
    <p
      data-testid="affiliate-disclosure"
      dir={english ? 'ltr' : 'rtl'}
      lang={english ? 'en' : 'he'}
      className={`text-xs text-forest-400 ${english ? 'text-left' : 'text-right'} ${className}`}
    >
      {TEXT[english ? 'en' : 'he']}
    </p>
  );
}

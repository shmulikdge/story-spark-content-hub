import { useEffect, useState } from 'react';
import { Languages } from 'lucide-react';

/**
 * בורר שפות עם תרגום אוטומטי של כל האתר (כולל כותרות מוצרים באנגלית מ-AliExpress),
 * באמצעות Google Website Translator. העברית היא שפת המקור.
 * הבחירה נשמרת בעוגייה googtrans, ולכן היא נשארת בין עמודים וביקורים.
 */
const LANGS = [
  { code: 'he', label: 'עברית' },
  { code: 'en', label: 'English' },
  { code: 'ar', label: 'العربية' },
  { code: 'ru', label: 'Русский' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
];

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: { translate?: { TranslateElement: new (opts: Record<string, unknown>, id: string) => unknown } };
  }
}

function currentLang(): string {
  try {
    const m = document.cookie.match(/googtrans=\/he\/([a-z-]+)/i);
    return m?.[1] ?? 'he';
  } catch {
    return 'he';
  }
}

function applyDir(code: string) {
  const rtl = code === 'he' || code === 'ar';
  document.documentElement.dir = rtl ? 'rtl' : 'ltr';
}

export function LanguageSwitcher() {
  const [lang, setLang] = useState('he');

  useEffect(() => {
    const code = currentLang();
    setLang(code);
    applyDir(code);
    if (code === 'he' || document.getElementById('gt-script')) return;
    window.googleTranslateElementInit = () => {
      new window.google!.translate!.TranslateElement(
        { pageLanguage: 'he', includedLanguages: LANGS.map((l) => l.code).join(','), autoDisplay: false },
        'google_translate_element',
      );
    };
    const s = document.createElement('script');
    s.id = 'gt-script';
    s.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    s.async = true;
    document.body.appendChild(s);
  }, []);

  const change = (code: string) => {
    const host = location.hostname;
    const value = code === 'he' ? '' : `/he/${code}`;
    const expires = code === 'he' ? 'Thu, 01 Jan 1970 00:00:00 GMT' : 'Fri, 31 Dec 2038 23:59:59 GMT';
    try {
      document.cookie = `googtrans=${value}; path=/; expires=${expires}`;
      document.cookie = `googtrans=${value}; path=/; domain=${host}; expires=${expires}`;
    } catch { /* ignore */ }
    setLang(code);
    location.reload();
  };

  return (
    <div className="relative flex items-center" translate="no">
      <div id="google_translate_element" className="hidden" />
      <label className="flex items-center gap-1 p-2 rounded-full text-forest-600 hover:bg-forest-50 transition-colors cursor-pointer">
        <Languages size={18} aria-hidden />
        <select
          value={lang}
          onChange={(e) => change(e.target.value)}
          aria-label="שפה / Language"
          className="bg-transparent text-sm font-semibold outline-none cursor-pointer"
        >
          {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
        </select>
      </label>
    </div>
  );
}

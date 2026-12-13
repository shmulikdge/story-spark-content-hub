import { useEffect, useState } from 'react';
import { Languages } from 'lucide-react';

/**
 * בורר שפות עם תרגום אוטומטי של כל האתר (Google Website Translator). העברית היא שפת המקור.
 * המעבר בין שפות נעשה בלי רענון עמוד. חזרה לעברית מרעננת פעם אחת כדי לנקות את התרגום.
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
    __gtPatched?: boolean;
  }
}

/** Google עוטף טקסטים ב-<font>, ו-React נופל ב-removeChild/insertBefore. התיקון המוכר: להתעלם מצמתים שכבר לא שם. */
function patchDom() {
  if (window.__gtPatched) return;
  window.__gtPatched = true;
  const origRemove = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) return child;
    return origRemove.call(this, child) as T;
  };
  const origInsert = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(this: Node, node: T, ref: Node | null): T {
    if (ref && ref.parentNode !== this) return node;
    return origInsert.call(this, node, ref) as T;
  };
}

function savedLang(): string {
  try {
    return document.cookie.match(/googtrans=\/he\/([a-z-]+)/i)?.[1] ?? 'he';
  } catch {
    return 'he';
  }
}

function setCookie(code: string) {
  const value = code === 'he' ? '' : `/he/${code}`;
  const expires = code === 'he' ? 'Thu, 01 Jan 1970 00:00:00 GMT' : 'Fri, 31 Dec 2038 23:59:59 GMT';
  try {
    document.cookie = `googtrans=${value}; path=/; expires=${expires}`;
    document.cookie = `googtrans=${value}; path=/; domain=${location.hostname}; expires=${expires}`;
  } catch { /* ignore */ }
}

function applyDir(code: string) {
  document.documentElement.dir = code === 'he' || code === 'ar' ? 'rtl' : 'ltr';
}

export function LanguageSwitcher() {
  const [lang, setLang] = useState('he');

  useEffect(() => {
    const code = savedLang();
    setLang(code);
    applyDir(code);
    patchDom();
    if (document.getElementById('gt-script')) return;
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
    setLang(code);
    setCookie(code);
    applyDir(code);
    if (code === 'he') {
      location.reload();
      return;
    }
    let tries = 0;
    const apply = () => {
      const combo = document.querySelector<HTMLSelectElement>('select.goog-te-combo');
      if (combo) {
        combo.value = code;
        combo.dispatchEvent(new Event('change'));
      } else if (tries++ < 40) {
        setTimeout(apply, 250);
      } else {
        location.reload(); // המתרגם לא נטען; הרענון יפעיל אותו לפי העוגייה
      }
    };
    apply();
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

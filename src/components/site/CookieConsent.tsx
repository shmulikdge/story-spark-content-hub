import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { OPEN_CONSENT_EVENT, readConsent, saveConsent, type ConsentChoice } from "@/lib/consent";

const TEXT = {
  he: {
    title: "עוגיות באתר",
    body: "אנחנו משתמשים בעוגיות הכרחיות כדי שהאתר יעבוד. באישור נוסיף גם אנליטיקס (Google) שעוזר לנו להבין מה שימושי. אפשר לשנות בחירה בכל עת.",
    all: "אישור הכל", essential: "הכרחיות בלבד", more: "מדיניות פרטיות", current: "הבחירה הנוכחית שלכם",
  },
  en: {
    title: "Cookies on this site",
    body: "We use essential cookies to make the site work. If you accept, we also add analytics (Google) that helps us see what is useful. You can change your choice at any time.",
    all: "Accept All", essential: "Essential Only", more: "Privacy Policy", current: "Your current choice",
  },
} as const;

/** באנר הסכמה תחתון. שני כפתורים שווים בגודל ובעיצוב. נפתח גם מקישור "הגדרות עוגיות" בפוטר. */
export function CookieConsent() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<ConsentChoice | null>(null);
  const [lang, setLang] = useState<"he" | "en">("he");
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setLang(new URLSearchParams(window.location.search).get("lang") === "en" ? "en" : "he");
    const stored = readConsent();
    setCurrent(stored);
    if (!stored) setOpen(true);
    const show = () => { setCurrent(readConsent()); setOpen(true); };
    window.addEventListener(OPEN_CONSENT_EVENT, show);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, show);
  }, []);
  useEffect(() => { if (open && current) first.current?.focus(); }, [open, current]);

  if (!open) return null;
  const t = TEXT[lang];
  const choose = (c: ConsentChoice) => { saveConsent(c); setCurrent(c); setOpen(false); };
  const btn = "flex-1 sm:flex-none sm:min-w-40 rounded-full border-2 border-forest-700 bg-forest-700 px-5 py-2.5 text-sm font-semibold text-cream-50 hover:bg-forest-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500 focus-visible:ring-offset-2";
  return (
    <div role="dialog" aria-modal="false" aria-labelledby="cookie-title" aria-describedby="cookie-body" dir={lang === "en" ? "ltr" : "rtl"} lang={lang}
      className="fixed inset-x-0 bottom-0 z-50 border-t border-cream-300 bg-cream-50/98 p-4 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-sm text-forest-700">
          <p id="cookie-title" className="font-display font-semibold text-forest-800">{t.title}</p>
          <p id="cookie-body" className="mt-0.5 leading-relaxed">
            {t.body}{" "}
            <Link to="/privacy" search={lang === "en" ? { lang: "en" } : {}} className="underline">{t.more}</Link>
            {current && <span className="ms-2 text-xs text-forest-500">({t.current}: {current === "all" ? t.all : t.essential})</span>}
          </p>
        </div>
        <div className="flex gap-3 sm:shrink-0">
          <button ref={first} type="button" className={btn} onClick={() => choose("essential")}>{t.essential}</button>
          <button type="button" className={btn} onClick={() => choose("all")}>{t.all}</button>
        </div>
      </div>
    </div>
  );
}

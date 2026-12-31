import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Mail } from "lucide-react";
import { CONTACT, CONTACT_EMAIL, FAQ, LEGAL_UPDATED, PAGES, UI, type LegalKey, type PageLang } from "@/data/legal";

type PageKey = LegalKey;
const PATH = { disclosure: "/disclosure", privacy: "/privacy", terms: "/terms", about: "/about", contact: "/contact", faq: "/faq", accessibility: "/accessibility" } as const;

function Shell({ k, lang, title, intro, children, showDate }: { k: PageKey; lang: PageLang; title: string; intro: string; children: React.ReactNode; showDate?: boolean }) {
  const ui = UI[lang];
  const other: PageLang = lang === "en" ? "he" : "en";
  const dir = lang === "en" ? "ltr" : "rtl";
  return (
    <div className="pt-20 lg:pt-24 animate-fade-in">
      <div className="bg-gradient-to-b from-cream-200 to-cream-50 py-12 md:py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center" dir={dir} lang={lang}>
          <h1 className="font-display text-3xl md:text-5xl font-bold text-forest-800">{title}</h1>
          <p className="text-forest-600 mt-3 leading-relaxed">{intro}</p>
          <div className="mt-4 flex items-center justify-center gap-3 text-xs text-forest-500">
            {showDate && <span>{ui.updated}: {LEGAL_UPDATED}</span>}
            <Link to={PATH[k]} search={other === "en" ? { lang: "en" } : {}} hrefLang={other} lang={other} aria-label={ui.switchLabel}
              className="rounded-full border border-forest-300 px-3 py-1 font-semibold text-forest-700 hover:bg-forest-100 transition-colors">
              {ui.switchTo}
            </Link>
          </div>
        </div>
      </div>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10" dir={dir} lang={lang}>{children}</div>
    </div>
  );
}

export function LegalPage({ k, lang }: { k: "disclosure" | "privacy" | "terms" | "about" | "accessibility"; lang: PageLang }) {
  const c = PAGES[k][lang];
  return (
    <Shell k={k} lang={lang} title={c.title} intro={c.intro} showDate={k !== "about"}>
      <div className="space-y-8">
        {c.sections.map((s) => (
          <section key={s.h}>
            <h2 className="font-display text-xl font-semibold text-forest-800 mb-2">{s.h}</h2>
            {s.p?.map((t) => <p key={t} className="text-forest-700 leading-relaxed mb-2">{t}</p>)}
            {s.ul && <ul className="list-disc ps-6 space-y-1.5 text-forest-700 leading-relaxed">{s.ul.map((t) => <li key={t}>{t}</li>)}</ul>}
          </section>
        ))}
      </div>
    </Shell>
  );
}

export function FaqPage({ lang }: { lang: PageLang }) {
  const c = FAQ[lang];
  return (
    <Shell k="faq" lang={lang} title={c.title} intro={c.intro}>
      <div className="space-y-3">
        {c.items.map((it) => (
          <details key={it.q} className="group glass-card rounded-2xl px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-display font-semibold text-forest-800 [&::-webkit-details-marker]:hidden">
              {it.q}
              <ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <p className="mt-3 text-forest-700 leading-relaxed">{it.a}</p>
          </details>
        ))}
      </div>
      <p className="mt-8 text-sm text-forest-600">
        <Link to="/contact" search={lang === "en" ? { lang: "en" } : {}} className="underline">{CONTACT[lang].title}</Link>
      </p>
    </Shell>
  );
}

export function ContactPage({ lang }: { lang: PageLang }) {
  const c = CONTACT[lang], ui = UI[lang];
  const [name, setName] = useState(""), [email, setEmail] = useState(""), [msg, setMsg] = useState("");
  const href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Our Pet Path${name ? ` - ${name}` : ""}`)}&body=${encodeURIComponent(`${msg}\n\n${name}${email ? `\n${email}` : ""}`)}`;
  const field = "w-full rounded-xl border border-forest-200 bg-white px-4 py-2.5 text-forest-800 focus:outline-none focus:ring-2 focus:ring-forest-400";
  return (
    <Shell k="contact" lang={lang} title={c.title} intro={c.intro}>
      <div className="glass-card rounded-2xl p-6 text-center">
        <Mail className="mx-auto text-forest-600" size={28} aria-hidden />
        <p className="mt-2 text-sm text-forest-600">{ui.mailHint}</p>
        <a href={`mailto:${CONTACT_EMAIL}`} dir="ltr" className="mt-1 inline-block font-display text-xl font-semibold text-forest-800 underline break-all">{CONTACT_EMAIL}</a>
        <p className="mt-2 text-xs text-forest-500">{ui.reply}</p>
      </div>
      <form className="mt-8 space-y-4" onSubmit={(e) => { e.preventDefault(); window.location.href = href; }}>
        <label className="block text-sm font-semibold text-forest-700">{ui.name}
          <input className={`${field} mt-1`} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="name" />
        </label>
        <label className="block text-sm font-semibold text-forest-700">{ui.email}
          <input className={`${field} mt-1`} type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} autoComplete="email" />
        </label>
        <label className="block text-sm font-semibold text-forest-700">{ui.message}
          <textarea className={`${field} mt-1 min-h-32`} required value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={2000} />
        </label>
        <button type="submit" className="btn-primary">{ui.send}</button>
        <p className="text-xs text-forest-500">{ui.formNote}</p>
      </form>
    </Shell>
  );
}

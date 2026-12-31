// הסכמת עוקיות. ברירת מחדל: הכרחיות בלבד. GTM/GA4 נטענים רק אחרי "אישור הכל".
export const CONSENT_KEY = "opp_consent";
export const CONSENT_EVENT = "opp:consent-changed";
export const OPEN_CONSENT_EVENT = "opp:open-consent";
export type ConsentChoice = "all" | "essential";

export function readConsent(storage: Pick<Storage, "getItem"> | null = safeStorage()): ConsentChoice | null {
  try {
    const raw = storage?.getItem(CONSENT_KEY);
    if (!raw) return null;
    const v = (JSON.parse(raw) as { choice?: unknown }).choice;
    return v === "all" || v === "essential" ? v : null;
  } catch { return null; }
}

export const hasAnalyticsConsent = () => readConsent() === "all";

function safeStorage(): Storage | null {
  try { return typeof window === "undefined" ? null : window.localStorage; } catch { return null; }
}

/** שומר את הבחירה ומפעיל/מכבה אנליטיקס בהתאם. מעבר מ"הכל" ל"הכרחיות" מרענן את הדף כדי להפסיק את התגיות שכבר נטענו. */
export function saveConsent(choice: ConsentChoice): void {
  if (typeof window === "undefined") return;
  const previous = readConsent();
  try { window.localStorage.setItem(CONSENT_KEY, JSON.stringify({ v: 1, choice, at: new Date().toISOString() })); } catch { /* ללא אחסון: הבחירה תקפה לטעינה הנוכחית בלבד */ }
  const w = window as unknown as { __oppConsent?: ConsentChoice; oppLoadAnalytics?: () => void };
  w.__oppConsent = choice;
  if (choice === "all") w.oppLoadAnalytics?.();
  else if (previous === "all") { clearAnalyticsCookies(); window.location.reload(); return; }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: choice }));
}

/** מוחק עוקיות Google Analytics של הדומיין (כמיטב היכולת; עוקיות HttpOnly או של דומיין אחר לא נגישות). */
export function clearAnalyticsCookies(): void {
  if (typeof document === "undefined") return;
  const host = location.hostname;
  const domains = [host, `.${host}`, `.${host.replace(/^www\./, "")}`];
  for (const c of document.cookie.split(";")) {
    const name = c.split("=")[0]!.trim();
    if (!/^(_ga|_gid|_gat|_gcl)/.test(name)) continue;
    for (const d of domains) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${d}`;
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  }
}

export const openConsentSettings = () => { if (typeof window !== "undefined") window.dispatchEvent(new Event(OPEN_CONSENT_EVENT)); };

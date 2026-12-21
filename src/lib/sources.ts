import type { Product } from "@/types/product";

/**
 * מקורות (חנויות/תוכניות שותפים). להוספת תוכנית חדשה מוסיפים שורה אחת כאן, בלי שינוי מבני:
 * slug יציב (נשמר במסד), שם תצוגה, ודומיינים לזיהוי אוטומטי מהקישור.
 * מקור שלא ברשימה אפשר להגדיר ידנית בפאנל הניהול (slug + שם תצוגה), והוא יוצג בכל האתר.
 */
export interface SourceDef {
  slug: string;
  label: string;
  /** תבניות לשם המארח (hostname). */
  hosts: RegExp[];
}

export const DEFAULT_SOURCE = "aliexpress";

export const SOURCES: SourceDef[] = [
  { slug: "aliexpress", label: "AliExpress", hosts: [/(^|\.)aliexpress\.(com|us|ru)$/, /(^|\.)ali\.ski$/, /(^|\.)aliexpress\.com\.[a-z]{2}$/] },
  { slug: "shein", label: "SHEIN", hosts: [/(^|\.)shein\.(com|co\.[a-z]{2}|[a-z]{2})$/, /(^|\.)shein\.com\.[a-z]{2}$/, /(^|\.)shein\.top$/] },
  { slug: "temu", label: "Temu", hosts: [/(^|\.)temu\.com$/] },
  { slug: "ebay", label: "eBay", hosts: [/(^|\.)ebay\.[a-z.]+$/, /(^|\.)ebay\.to$/] },
  { slug: "amazon", label: "Amazon", hosts: [/(^|\.)amazon\.[a-z.]+$/, /(^|\.)amzn\.(to|com|eu|asia)$/, /(^|\.)a\.co$/] },
  { slug: "banggood", label: "Banggood", hosts: [/(^|\.)banggood\.com$/, /(^|\.)bnggd\.com$/] },
  { slug: "dhgate", label: "DHgate", hosts: [/(^|\.)dhgate\.com$/, /(^|\.)dhgate\.cn$/] },
  { slug: "impact", label: "Impact (רשת שותפים)", hosts: [] },
  { slug: "ksp", label: "KSP", hosts: [/(^|\.)ksp\.co\.il$/] },
];

/** מזהה את המקור לפי הקישור. מחזיר null אם לא מזוהה. לא משנה את הקישור. */
export function detectSource(url: string): SourceDef | null {
  let host: string;
  try {
    host = new URL(url.trim()).hostname.toLowerCase();
  } catch {
    return null;
  }
  return SOURCES.find((s) => s.hosts.some((re) => re.test(host))) ?? null;
}

/** ממיר שם חופשי (גם בעברית או עם רווחים) ל-slug תקין: אותיות לטיניות קטנות, ספרות ומקפים. */
export function toSourceSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export const isValidSourceSlug = (slug: string) => /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(slug);

export function sourceLabel(slug: string, customLabel?: string | null): string {
  const known = SOURCES.find((s) => s.slug === slug);
  if (known) return known.label;
  if (customLabel?.trim()) return customLabel.trim();
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) || "חנות";
}

/** טקסט כפתור הרכישה: "לרכישה ב-SHEIN", ואם המקור לא ידוע, ניסוח כללי. */
export function ctaLabel(slug: string, customLabel?: string | null): string {
  const known = SOURCES.find((s) => s.slug === slug);
  const label = known?.label ?? customLabel?.trim();
  return label ? `לרכישה ב-${label}` : "לצפייה במוצר";
}

/** המקורות שיש להם מוצרים פעילים כרגע, לפי סדר הרשימה, ואחריהם מקורות מותאמים. */
export function activeSources(products: Pick<Product, "source" | "sourceLabel">[]) {
  const counts = new Map<string, { slug: string; label: string; count: number }>();
  for (const p of products) {
    const cur = counts.get(p.source);
    if (cur) cur.count++;
    else counts.set(p.source, { slug: p.source, label: sourceLabel(p.source, p.sourceLabel), count: 1 });
  }
  const order = (slug: string) => {
    const i = SOURCES.findIndex((s) => s.slug === slug);
    return i === -1 ? SOURCES.length : i;
  };
  return [...counts.values()].sort((a, b) => order(a.slug) - order(b.slug) || a.label.localeCompare(b.label));
}

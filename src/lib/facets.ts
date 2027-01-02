import { verifiedFeatures } from "../../supabase/functions/_shared/classify";
import { PET_TO_SPECIES, type Species } from "../../supabase/functions/_shared/enrich";

/** facets: ערכים מנורמלים לסינון מהיר (GIN). אותו מבנה לכל חנות. */
export interface Facets {
  species: Species[];
  category_slug: string;
  sub_category_slug: string;
  features: string[];
  size: "small" | "medium" | "large" | null;
  suggested_category?: string | null;
}

export const FEATURE_LABELS: Record<string, string> = {
  gps: "GPS", "4g": "4G", waterproof: "עמיד במים", led: "LED", usb: "USB", bluetooth: "Bluetooth", wifi: "WiFi",
  adjustable: "מתכוונן", automatic: "אוטומטי", rechargeable: "נטען", camera: "מצלמה", reflective: "רפלקטיבי", foldable: "מתקפל",
  "no-pull": "נגד משיכה", "anti-slip": "מונע החלקה",
};
export const featureLabel = (f: string) => FEATURE_LABELS[f] ?? f.toUpperCase();

const RULES: [string, RegExp][] = [
  ["gps", /\bgps\b/i], ["4g", /\b4g\b|\blte\b/i], ["waterproof", /waterproof|water[- ]resistant|\bip6\d\b|עמיד\s+במים|אטום\s+למים/i],
  ["led", /\bled\b|נורית|תאורה/i], ["usb", /\busb\b/i], ["bluetooth", /bluetooth|בלוטות/i], ["wifi", /wi-?fi|וייפיי|ווי\s?פיי/i],
  ["adjustable", /adjustable|מתכוונן/i], ["automatic", /automatic|\bauto\b|אוטומטי/i], ["rechargeable", /rechargeable|נטען/i],
  ["camera", /camera|מצלמה/i], ["reflective", /reflective|רפלקטיבי/i], ["foldable", /foldable|collapsible|מתקפל/i],
  ["no-pull", /no[- ]pull|anti[- ]pull|נגד משיכה|ללא משיכה/i], ["anti-slip", /non[- ]slip|anti[- ]slip|מונע החלקה/i],
];
/** זיהוי תכונות דטרמיניסטי מטקסט (אנגלית/עברית), בלי LLM. */
export const detectFeatures = (...texts: (string | null | undefined)[]): string[] => {
  const t = texts.filter(Boolean).join(" \n ");
  return RULES.filter(([, re]) => re.test(t)).map(([k]) => k);
};

interface FacetSource {
  petTypes?: string[]; category?: string; subcategory?: string; petSize?: string | null;
  title?: string; originalTitle?: string | null; description?: string | null; facets?: Partial<Facets> | null;
}
/** בונה facets מהעמודות הסמכותיות (חיה/קטגוריה/גודל), ומאחד תכונות: קיימות (AI/ידני) + זיהוי מהטקסט. */
export function buildFacets(p: FacetSource): Facets {
  const species = [...new Set((p.petTypes ?? []).map((x) => PET_TO_SPECIES[x]).filter((x): x is Species => !!x))];
  // רק תכונות עם הוכחה בטקסט. תגיות ישנות או שנוספו ע"י AI בלי ראיה נמחקות.
  const features = verifiedFeatures(p.title, p.originalTitle, p.description).slice(0, 12);
  const size = p.petSize === "small" || p.petSize === "medium" || p.petSize === "large" ? p.petSize : null;
  return {
    species, category_slug: p.category ?? "", sub_category_slug: p.subcategory ?? "", features, size,
    ...(p.facets?.suggested_category ? { suggested_category: p.facets.suggested_category } : {}),
  };
}

import { isFresh, type Offer } from "@/lib/offers";

export type ImagePolicy = "mirror_allowed" | "hotlink_only" | "api_only";

export interface StoreRule {
  slug: string;
  allow_static_price: boolean;
  image_policy: ImagePolicy;
  link_rel: string;
}

export const DEFAULT_REL = "sponsored nofollow noopener";
export const DEFAULT_RULE: Omit<StoreRule, "slug"> = { allow_static_price: true, image_policy: "hotlink_only", link_rel: DEFAULT_REL };

const REL_TOKENS = new Set(["sponsored", "nofollow", "noopener", "noreferrer", "ugc"]);

/** rel בטוח: רק אסימונים מוכרים, ותמיד sponsored + nofollow + noopener בקישורי שותפים. */
export function sanitizeRel(rel: string | null | undefined): string {
  const tokens = new Set((rel ?? "").toLowerCase().split(/\s+/).filter((t) => REL_TOKENS.has(t)));
  for (const t of ["sponsored", "nofollow", "noopener"]) tokens.add(t);
  return [...tokens].join(" ");
}

export type RuleMap = Record<string, StoreRule>;
export const ruleFor = (rules: RuleMap | undefined, store: string): StoreRule => rules?.[store] ?? { slug: store, ...DEFAULT_RULE };
export const relFor = (rules: RuleMap | undefined, store: string) => sanitizeRel(ruleFor(rules, store).link_rel);

/**
 * מחיר שמור מותר להצגה רק אם החנות מתירה. חנות שאוסרת מחיר סטטי מציגה מחיר רק מסנכרון API טרי,
 * ובכל מקרה אחר ההצעה הופכת ל"בדוק מחיר עדכני בחנות" (וכך גם ה-JSON-LD, כי הוא נבנה מההצעות המסוננות).
 */
export function applyOfferCompliance(offers: Offer[], rules: RuleMap | undefined, now = Date.now()): Offer[] {
  return offers.map((o) => {
    const rule = ruleFor(rules, o.store);
    if (rule.allow_static_price) return o;
    if (o.priceSource === "api_sync" && isFresh(o, now)) return o;
    return { ...o, price: null, originalPrice: null, priceSource: "check_on_store" as const };
  });
}

/** האם להציג מחיר של מוצר "ישן" (שדה products.price) לפי מקורו. */
export const productPriceAllowed = (rules: RuleMap | undefined, source: string) => ruleFor(rules, source).allow_static_price;

/** ייבוא: מסיר מחיר ותמונה שהמדיניות אוסרת. מחזיר גם הערות להצגה בתצוגה המקדימה. */
export function enforceImportRule<T extends { store?: string; price: string; original_price: string; image_url: string }>(row: T, rules: RuleMap | undefined): { row: T; notes: string[] } {
  const rule = ruleFor(rules, row.store ?? "");
  const notes: string[] = [];
  const out = { ...row };
  if (!rule.allow_static_price && (out.price || out.original_price)) { out.price = ""; out.original_price = ""; notes.push("מחיר הוסר (החנות לא מתירה מחיר שמור)"); }
  if (rule.image_policy === "api_only" && out.image_url) { out.image_url = ""; notes.push("תמונה הוסרה (מדיניות: רק דרך ה-API)"); }
  return { row: out, notes };
}

export const DISCLOSURE_TEXT = "גילוי נאות: חלק מהקישורים באתר הם קישורי שותפים. אם תרכשו דרכם ייתכן שנקבל עמלה, ללא עלות נוספת עבורכם.";

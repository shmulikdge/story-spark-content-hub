// הערכת מע"מ/מכס ליבוא אישי לישראל. הערכה בלבד, דטרמיניסטית, לא ייעוץ מס.
// כללים (נכון ל-RULES_AS_OF): עד $75 לחבילה (ערך הטובין בלי משלוח/ביטוח) פטור מכל מיסי היבוא; $75-$500 פטור ממכס אך חייב במע"מ
// (מחושב על ערך כולל משלוח וביטוח); מעל $500 מכס ומע"מ לפי סיווג המוצר, ולכן אין הערכה מספרית.
// מקור: הנחיית רשות המסים (עודכנה 21.6.2026), החזרת הסף ל-$75. יש לעדכן כאן כשהכללים משתנים.
export const RULES_AS_OF = "2026-06";
export const VAT_RATE = 0.18;
export const EXEMPT_USD = 75;
export const CUSTOMS_LIMIT_USD = 500;
/** שער דולר-שקל להמרה בהערכה. קבוע מקורב, לא שער חי: ההערכה מסומנת ככזו בממשק. */
export const USD_ILS_ESTIMATE = 3.3;

export type ImportEstimate =
  | { kind: "exempt"; goodsUsd: number }
  | { kind: "vat"; goodsUsd: number; shippingKnown: boolean; vatIls: number }
  | { kind: "high_value"; goodsUsd: number }
  | { kind: "unknown" };

export function israelImportEstimate(input: { priceIls: number | null; shippingIls?: number | null; usdIls?: number }): ImportEstimate {
  const rate = input.usdIls ?? USD_ILS_ESTIMATE;
  if (input.priceIls === null || !(input.priceIls >= 0) || !(rate > 0)) return { kind: "unknown" };
  const goodsUsd = input.priceIls / rate;
  if (goodsUsd <= EXEMPT_USD) return { kind: "exempt", goodsUsd };
  if (goodsUsd > CUSTOMS_LIMIT_USD) return { kind: "high_value", goodsUsd };
  const shipping = input.shippingIls ?? null;
  const base = input.priceIls + (shipping ?? 0);
  return { kind: "vat", goodsUsd, shippingKnown: shipping !== null, vatIls: Math.round(base * VAT_RATE) };
}

export function importEstimateText(e: ImportEstimate): string | null {
  switch (e.kind) {
    case "unknown": return null;
    case "exempt": return `הערכה: ערך המוצר (כ-$${Math.round(e.goodsUsd)}) עד $75, ולכן בדרך כלל פטור ממע"מ ומכס ביבוא אישי.`;
    case "vat": return `הערכה: הערך מעל $75, ולכן צפוי מע"מ של כ-₪${e.vatIls}${e.shippingKnown ? " (כולל משלוח)" : " (לפני תוספת משלוח, שנכלל בבסיס המע\"מ)"}. מכס לא צפוי עד $500.`;
    case "high_value": return "הערכה: ערך המוצר מעל $500, ולכן מכס ומע\"מ נקבעים לפי סיווג המוצר ואין כאן הערכה מספרית.";
  }
}
export const IMPORT_DISCLAIMER = "הערכה בלבד לפי כללי רשות המסים שנכונים ל-06/2026 ושער משוער. החיוב בפועל נקבע בעת היבוא.";

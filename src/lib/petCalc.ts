// מחשבוני חיות מחמד. הערכות כלליות בלבד, לא תחליף לייעוץ וטרינרי.
export type DogSize = "small" | "medium" | "large";
export type Activity = "low" | "normal" | "high";
export type FoodType = "dry" | "wet";

/** גיל באנושי: שנה ראשונה 15, שנייה עוד 9 (=24), ואז לפי גודל (קטן 4, בינוני 5, גדול 6). חתול: 15, 24, ואז 4 לשנה. */
const PER_YEAR_AFTER_TWO: Record<"cat" | DogSize, number> = { cat: 4, small: 4, medium: 5, large: 6 };

export function humanAge(kind: "cat" | DogSize, ageYears: number): number | null {
  if (!Number.isFinite(ageYears) || ageYears < 0 || ageYears > 30) return null;
  const a = ageYears;
  const h = a <= 1 ? a * 15 : a <= 2 ? 15 + (a - 1) * 9 : 24 + (a - 2) * PER_YEAR_AFTER_TWO[kind];
  return Math.round(h * 10) / 10;
}

export interface FeedingResult { kcalMin: number; kcalMax: number; kcal: number; gramsMin: number; gramsMax: number; grams: number }

/** RER = 70 x kg^0.75. מכפיל פעילות: כלב 1.2/1.6/2.0, חתול 1.0/1.2/1.6. טווח של פלוס/מינוס 10%. מזון יבש 3.5 קק"ל לגרם, רטוב 1.0. */
export function dailyFeeding(kind: "dog" | "cat", kg: number, activity: Activity, food: FoodType): FeedingResult | null {
  if (!Number.isFinite(kg) || kg < 0.5 || kg > 100) return null;
  const mult = kind === "dog" ? { low: 1.2, normal: 1.6, high: 2.0 }[activity] : { low: 1.0, normal: 1.2, high: 1.6 }[activity];
  const kcal = 70 * Math.pow(kg, 0.75) * mult;
  const density = food === "dry" ? 3.5 : 1.0;
  const r = (n: number) => Math.round(n);
  return { kcal: r(kcal), kcalMin: r(kcal * 0.9), kcalMax: r(kcal * 1.1), grams: r(kcal / density), gramsMin: r((kcal * 0.9) / density), gramsMax: r((kcal * 1.1) / density) };
}

/** משקל כלב לפי גודל, להצגת ברירת מחדל סבירה. */
export const DOG_SIZE_KG: Record<DogSize, [number, number]> = { small: [1, 10], medium: [10, 25], large: [25, 60] };

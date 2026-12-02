const ils = new Intl.NumberFormat("he-IL", { style: "currency", currency: "ILS" });

export const formatPrice = (value: number) => ils.format(value);

export const discountPercent = (price: number | null, original: number | null) =>
  price !== null && original !== null && original > price
    ? Math.round((1 - price / original) * 100)
    : 0;

/** מחזיר את הקישור רק אם הוא https תקין, אחרת undefined. */
export function safeHttpsUrl(url: string): string | undefined {
  try {
    return new URL(url).protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}

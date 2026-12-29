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

/** ממיר משך בפורמט "2h 45m" לעברית: "2 ש' 45 ד'". מחזיר את המקור אם אין התאמה. */
export function formatDuration(value?: string | null): string {
  if (!value) return '';
  const hours = value.match(/(\d+)\s*h/i)?.[1];
  const mins = value.match(/(\d+)\s*m/i)?.[1];
  const parts: string[] = [];
  if (hours) parts.push(`${hours} ש'`);
  if (mins) parts.push(`${mins} ד'`);
  return parts.length ? parts.join(' ') : value;
}

/** ממיר תאריך ISO (YYYY-MM-DD) לתצוגה עברית, למשל "20 ביולי 2025". */
export function formatDateHe(value?: string | null): string {
  if (!value) return '';
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat('he-IL', { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
}

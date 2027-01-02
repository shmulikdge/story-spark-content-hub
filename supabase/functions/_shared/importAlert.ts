// התראת יבוא למוצרים עם רכיב אלחוט/תקשורת. דטרמיניסטי בלבד (בלי AI): מילות מפתח בכותרת/תיאור.

/** [תווית תצוגה, ביטוי]. גבולות מילה כדי ש-"sim" לא יתפוס "simple" ו-"rf" לא יתפוס "surf". */
const RULES: [string, RegExp][] = [
  ["GPS", /\bgps\b|מיקום לווייני/i],
  ["4G", /\b4g\b/i],
  ["LTE", /\blte\b/i],
  ["SIM", /\bsim(?:\s*card)?\b|כרטיס\s*סים/i],
  ["WiFi", /\bwi-?fi\b|וויי?פיי|ווי פיי/i],
  ["Bluetooth", /\bbluetooth\b|בלוטות['׳]?/i],
  ["RF", /\brf\b|\b(?:315|433|868|915)\s?mhz\b|\b2\.4\s?ghz\b/i],
  ["משדר", /\btransmitter\b|משדר/i],
  ["לייזר", /\blaser\b|לייזר/i],
  ["רדיו", /\bradio\b|רדיו/i],
];

export function detectWirelessKeywords(...texts: (string | null | undefined)[]): string[] {
  const t = texts.filter(Boolean).join(" \n ");
  return RULES.filter(([, re]) => re.test(t)).map(([k]) => k);
}

/** טקסט התראה תמציתי בעברית, או null כשאין רכיב כזה. המידע כללי ואינו ייעוץ משפטי. */
export function buildImportAlert(...texts: (string | null | undefined)[]): string | null {
  const found = detectWirelessKeywords(...texts);
  if (!found.length) return null;
  const onlyLaser = found.length === 1 && found[0] === "לייזר";
  const head = `במוצר זה זוהה רכיב (${found.join(", ")}).`;
  const body = onlyLaser
    ? "מכשירי לייזר כפופים להגבלות בטיחות ויבוא, ולכן כדאי לוודא מול החנות ומול הרשויות לפני הרכישה."
    : "ציוד תקשורת ואלחוט כפוף לבדיקות התאמה של משרד התקשורת, ויבוא אישי בכמות קטנה נבדק אחרת מיבוא מסחרי (למכירה חוזרת), שבדרך כלל דורש אישור סוג. מומלץ לוודא מול החנות ומשרד התקשורת לפני הרכישה.";
  return `${head} ${body} המידע כללי ואינו ייעוץ משפטי.`;
}

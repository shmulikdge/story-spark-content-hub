// תמונות: העלאה לרזולוציה מלאה וניקוי כפילויות (אותה תמונה בגדלים שונים).

/** מסיר סיומות גודל של AliExpress (_640x640.jpg, .jpg_220x220q75.jpg_.webp) וממיר תמונות eBay לגודל מקסימלי. */
export function hiResUrl(raw: string): string {
  let u = raw.trim();
  if (u.startsWith("//")) u = `https:${u}`;
  if (/^https:\/\/[^/]*alicdn\.com\//i.test(u) || /^https:\/\/[^/]*aliexpress-media\.com\//i.test(u)) {
    u = u.replace(/(\.(?:jpe?g|png|webp))(?:_\d+x\d+(?:q\d+)?(?:\.(?:jpe?g|png|webp))?)?(?:_?\.(?:webp|avif))?$/i, "$1");
  }
  if (/^https:\/\/i\.ebayimg\.com\//i.test(u)) u = u.replace(/\/s-l\d+\.(jpg|png|webp)$/i, "/s-l1600.$1");
  return u;
}

/** מפתח זהות לתמונה: בלי פרמטרי שאילתה, ובלי גודל. */
export const imageKey = (u: string): string => hiResUrl(u).replace(/[?#].*$/, "").toLowerCase();

/** https בלבד, רזולוציה מלאה, בלי כפילויות, שומר סדר. */
export function dedupeImages(urls: (string | null | undefined)[], max = 12): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of urls) {
    if (typeof raw !== "string" || !raw.trim()) continue;
    const u = hiResUrl(raw);
    if (!/^https:\/\//i.test(u)) continue;
    const k = imageKey(u);
    if (seen.has(k)) continue;
    seen.add(k); out.push(u);
    if (out.length >= max) break;
  }
  return out;
}

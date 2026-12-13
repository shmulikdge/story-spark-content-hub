/**
 * מתרגם חיפוש בעברית למילות חיפוש באנגלית ומסנן תוצאות לא רלוונטיות.
 * AliExpress מחפש לפי טקסט בלבד, ולכן "אוכל לדגים" מחזיר גם מנורות וזנבות בת ים.
 * כל קבוצה: מילות עברית (בלי אותיות שימוש) -> מילת חיפוש באנגלית + מילים שחייבות להופיע בכותרת.
 */
interface Term {
  he: string[];
  en: string;
  /** מספיק שאחת מהן תופיע בכותרת. */
  match: string[];
  /** true = סוג מוצר (חובה בכותרת). false = סוג חיה (משפיע רק על מילת החיפוש). */
  kind: boolean;
}

const TERMS: Term[] = [
  { he: ["אוכל", "מזון", "פתיתים", "גרגירים"], en: "food", match: ["food", "feed", "flake", "pellet", "kibble", "treat", "snack", "seed", "diet"], kind: true },
  { he: ["חטיף", "חטיפים", "פינוק", "פינוקים"], en: "treats", match: ["treat", "snack", "chew", "jerky"], kind: true },
  { he: ["מיטה", "מיטות", "מזרן", "כרית"], en: "bed", match: ["bed", "mat", "cushion", "pad", "sofa", "nest"], kind: true },
  { he: ["צעצוע", "צעצועים", "משחק", "משחקים"], en: "toy", match: ["toy", "ball", "chew", "squeak", "puzzle", "plush", "rope"], kind: true },
  { he: ["רצועה", "רצועות"], en: "leash", match: ["leash", "lead", "rope"], kind: true },
  { he: ["רתמה", "רתמות"], en: "harness", match: ["harness", "vest"], kind: true },
  { he: ["קולר", "קולרים"], en: "collar", match: ["collar", "necklace"], kind: true },
  { he: ["קערה", "קערות", "שתייה", "מזרקת", "מזרקה"], en: "bowl feeder", match: ["bowl", "feeder", "fountain", "dispenser", "water"], kind: true },
  { he: ["כלוב", "כלובים", "בית"], en: "cage", match: ["cage", "house", "hut", "habitat", "nest"], kind: true },
  { he: ["מברשת", "מברשות", "סירוק"], en: "brush", match: ["brush", "comb", "glove", "deshedding"], kind: true },
  { he: ["שמפו", "רחצה", "אמבטיה"], en: "shampoo", match: ["shampoo", "bath", "wash", "towel"], kind: true },
  { he: ["מסנן", "פילטר"], en: "filter", match: ["filter", "sponge", "pump"], kind: true },
  { he: ["תאורה", "מנורה"], en: "light", match: ["light", "lamp", "led"], kind: true },
  { he: ["מחמם"], en: "heater", match: ["heater", "heating"], kind: true },
  { he: ["אקווריום", "אקוריום"], en: "aquarium", match: ["aquarium", "fish tank", "tank"], kind: true },
  { he: ["נשיאה", "תיק", "מנשא"], en: "carrier", match: ["carrier", "bag", "backpack", "travel"], kind: true },
  { he: ["גלגל", "גלגלים"], en: "wheel", match: ["wheel"], kind: true },
  { he: ["נדנדה", "נדנדות", "מתלה"], en: "swing perch", match: ["swing", "perch", "stand", "ladder"], kind: true },
  { he: ["כלבים", "כלב"], en: "dog", match: ["dog", "puppy", "pet"], kind: false },
  { he: ["חתולים", "חתול"], en: "cat", match: ["cat", "kitten", "pet"], kind: false },
  { he: ["דגים", "דג"], en: "fish", match: ["fish", "aquarium", "betta", "goldfish", "guppy", "koi", "tank"], kind: false },
  { he: ["תוכים", "תוכי", "ציפורים", "ציפור"], en: "parrot bird", match: ["parrot", "bird", "budgie", "cockatiel", "pet"], kind: false },
  { he: ["אוגר", "אוגרים", "מכרסמים", "שרקן", "ארנבון", "ארנב", "שרקנים"], en: "hamster", match: ["hamster", "rabbit", "guinea", "rodent", "gerbil", "chinchilla", "small animal", "pet"], kind: false },
];

/** אותיות שימוש בתחילת מילה: ל, ב, ה, ו, ש, כ, מ */
const strip = (w: string) => (/^[לבהושכמ]/.test(w) && w.length > 3 ? w.slice(1) : w);

/** מילים שמעידות על מוצר שלא קשור, כשמחפשים מוצרי חיות. */
const OFF_TOPIC = ["mermaid", "swimsuit", "bikini", "costume", "wedding", "valve", "irrigation", "ceiling", "dome light", "boat", "marine", "rv ", "car seat cover", "for women", "for men", "human", "baby", "toddler"];

export interface SearchIntent {
  keywords: string;
  accepts: (title: string) => boolean;
}

export function interpretSearch(raw: string): SearchIntent {
  const words = raw.trim().split(/\s+/).filter(Boolean);
  const english: string[] = [];
  const kindTerms: Term[] = [];
  let understood = 0;
  for (const word of words) {
    const candidates = [word, strip(word)];
    const term = TERMS.find((t) => t.he.some((h) => candidates.includes(h)));
    if (term) {
      understood++;
      if (!english.includes(term.en)) english.push(term.en);
      if (term.kind) kindTerms.push(term);
    } else if (/^[\x20-\x7e]+$/.test(word)) {
      english.push(word);
    }
  }
  if (!understood) return { keywords: raw.trim(), accepts: () => true };
  const keywords = english.join(" ") || raw.trim();
  return {
    keywords,
    accepts: (title: string) => {
      const t = title.toLowerCase();
      if (OFF_TOPIC.some((w) => t.includes(w))) return false;
      return kindTerms.every((term) => term.match.some((m) => t.includes(m)));
    },
  };
}

// סיווג דטרמיניסטי (בלי AI) לקטגוריה ראשית אחת, מינים, תכונות מאומתות וחסימת פריטים לא רלוונטיים.
// קובץ טהור: משמש את האפליקציה (ייבוא/עריכה), את פונקציות ה-Edge ואת סקריפט ההגירה.
// קטגוריה ראשית = העמודות category + subcategory בלבד. need/features הם פילטרים משניים ואינם משפיעים עליה.

export type Species = "dogs" | "cats" | "rodents" | "fish" | "birds";
export interface Placement { category: string; subcategory: string }

const has = (re: RegExp, t: string) => re.test(t);
const norm = (...t: (string | null | undefined)[]) => t.filter(Boolean).join(" \n ").toLowerCase().replace(/\s+/g, " ");

/** חוסמים: ילדים/חיקוי, ציוד וטרינרי/תעשייתי, חומרי גלם, ובלתי קשור לחיות מחמד. */
const BLOCK: [string, RegExp][] = [
  ["kids_toy", /pretend play|for (children|kids)|kids? toy|3 to 6 years|educational pet|dollhouse/],
  ["vet_industrial", /veterinary icu|icu incubator|incubator|hospital|surgical|anesthesia|x-?ray|\bclinic\b/],
  ["craft_hardware", /\bd-?ring|dee ring|\bcraft\b|\bbuckle[sd]?\b.*\b(craft|strapping)|webbing|strapping rings/],
  ["not_pet", /\bwomen'?s?\b|\bmen'?s\b|\bshav(e|ing)\b|\bhats?\b|lingerie|\bshoes?\b.*\b(women|men)\b|\bwig\b/],
];
const PET_SIGNAL = /\b(pets?|dogs?|puppy|puppies|cats?|kittens?|canine|feline|hamster|rabbit|bird|parrot|fish|aquarium|rodent|paws?|grooming)\b|כלב|חתול|חיות? מחמד/;
export const PRICE_CEILING_ILS = 2000;

export interface BlockResult { blocked: boolean; reason: string | null }
export function blockReason(title: string, description?: string | null, priceIls?: number | null, opts: { includeCommercial?: boolean } = {}): BlockResult {
  const t = norm(title, description);
  for (const [reason, re] of BLOCK) if (has(re, t)) return { blocked: true, reason };
  // "plush doll" נחסם רק כשאין סימן לצעצוע לחיות (לעיסה/צווחן/כלב/חתול)
  if (has(/plush doll/, t) && !has(/\b(chew|squeak\w*|dogs?|cats?|pets?)\b/, t)) return { blocked: true, reason: "kids_doll" };
  if (!has(PET_SIGNAL, norm(title))) {
    // בלי מילת חיה בכותרת: מאשרים רק אם התיאור מזכיר חיה, אחרת זה פריט לא קשור
    if (!has(PET_SIGNAL, norm(description))) return { blocked: true, reason: "no_pet_signal" };
  }
  if (!opts.includeCommercial && priceIls != null && priceIls > PRICE_CEILING_ILS) return { blocked: true, reason: "price_outlier" };
  return { blocked: false, reason: null };
}

const R = {
  water: /fountain|water dispenser|water feeder|drinking (bowl|fountain)|water bottle|water bowl/,
  bowl: /\b(bowls?|dish(es)?)\b/,
  feederDevice: /auto(matic)? (pet |cat |dog )?feeder|smart (pet )?feeder|pet feeder|(?:cat|dog|pet) food dispenser/,
  toyish: /treat ball|puzzle|\btoys?\b|chew|snuffle/,
  hygiene: /pee pads?|puppy pads?|potty|training pads?|urine|odou?r|enzymatic|poop|waste bag|litter|diaper|grass mat|deodori[sz]|underpad|incontinence|stain (and|&) odou?r/,
  drying: /\bdry(ing|er)?\b|blow(er)?\b|hair dryer/,
  washing: /\bpaw (washer|cleaner)|foot (washer|cleaner)|shampoo|\bbath(ing)?\b(?!.*glove)|shower|wash(ing)? (tub|cup)/,
  brushes: /\b(brush|comb|gloves?|deshedding|hair remov|slicker)\b/,
  care: /nail|clipper|trimmer|grinder|ear clean|cotton (sticks|swab)|tear stain|eye (clean|comb)|toothbrush|dental|claw|groom/,
  stairs: /\b(stairs|steps|ramp)\b/,
  seatCover: /seat cover|hammock|seat protector|car (seat )?protector|trunk (mat|liner)/,
  carSeat: /car (booster|seat)\b|booster seat/,
  collar: /\b(gps|tracker|tracking|airtag|locator)\b|\bcollars?\b(?!.*(replacement|cover))/,
  walking: /\b(leash(es)?|leads?|harness(es)?|vests?|retractable|seat ?belt|tether|muzzle)\b/,
  carrier: /\b(carriers?|backpacks?|slings?|strollers?|travel bag|tote|trolley)\b/,
  fashion: /\b(coat|jacket|sweater|hoodie|costume|clothes|clothing|raincoat|pajamas?|bandana|bow ?tie|dress|shirt|boots|socks)\b/,
  cages: /\b(crate|cage|playpen|pen|fence|enclosure|gate|barrier)\b/,
  outdoorHome: /\b(kennel|dog ?house|tent|shelter|igloo|house)\b/,
  indoorHome: /\b(cave|nest house|hideout|den)\b/,
  coolingBed: /cooling (bed|cot)|cooling.*\b(bed|cot)\b/,
  coolingMat: /cooling mat|cool mat|ice (silk )?mat/,
  elevated: /elevated|raised|\bcot\b/,
  blanket: /blanket|pillow|cushion|throw/,
  bedCover: /bed covers?|sofa (cover|protector|protective|mat)|couch cover|\bliner\b/,
  mat: /\b(mat|mattress|pad)\b/,
  bed: /\b(beds?|sofa|couch|lounger|donut|recliner|nest|sleeping)\b/,
  scratch: /scratch(er|ing)?\b(?!.*(sofa|proof))|cat tree|climbing/,
  interactive: /puzzle|snuffle|treat (dispens|ball)|interactive|lick mat|slow feed|soundboard|talking button|sound button|recordable button|nose ?work|enrichment/,
  chew: /chew|squeak|\brope\b|\bbones?\b|teething|indestructible|aggressive|fetch|\bballs?\b|\btoys?\b|frisbee|plush/,
  wheel: /wheel|tunnel/,
  swing: /swing|ladder|perch/,
  food: /\b(treats?|snacks?|jerky|kibble|dog food|cat food)\b/,
};

function toyPlacement(t: string): Placement | null {
  const p = (subcategory: string): Placement => ({ category: "toys", subcategory });
  if (has(R.scratch, t)) return p("scratch");
  if (has(R.wheel, t)) return p("wheels");
  if (has(R.swing, t)) return p("swings");
  if (has(R.interactive, t)) return p("interactive");
  if (has(R.chew, t)) return p("chew");
  return null;
}

/** קטגוריה ראשית + תת-קטגוריה ממזהי taxonomy.ts. null = אין התאמה (לסמן לבדיקה, לא לזרוק ל-fallback). */
export function classifyPlacement(title: string, description?: string | null): Placement | null {
  const t = norm(title);
  const p = (category: string, subcategory: string): Placement => ({ category, subcategory });
  // ברירת המחדל הישנה (accessories/stairs) נשארת רק כשיש מדרגות/רמפה בפועל
  if (has(R.stairs, t)) return p("accessories", "stairs");
  if (has(R.hygiene, t)) return p("accessories", "hygiene");
  if (has(R.water, t)) return p("food", "water");
  if (!has(R.walking, t) && (has(R.bowl, t) || (has(R.feederDevice, t) && !has(R.toyish, t)))) return p("food", "bowls");
  if (has(/\btoys?\b|chew/, t) && !has(/\b(beds?|sofa|blanket|kennel|house|cage|crate)\b/, t)) return toyPlacement(t);
  if (has(R.seatCover, t)) return p("travel", "seat-covers");
  if (has(R.carSeat, t)) return p("travel", "car-seats");
  if (has(R.fashion, t) && !has(/harness/, t)) return p("accessories", "fashion");
  if (has(R.collar, t)) return p("travel", "collars");
  if (has(R.walking, t)) return p("travel", "walking");
  if (has(R.drying, t)) return p("grooming", "drying");
  if (has(R.brushes, t) && !has(/\bbed\b/, t)) return p("grooming", "brushes");
  if (has(R.washing, t)) return p("grooming", "washing");
  if (has(R.care, t) && !has(/chew|\btoys?\b/, t)) return p("grooming", "care");
  if (has(R.carrier, t) && !has(R.cages, t)) return p("travel", "carriers");
  const bedish = has(/\b(beds?|sofa|donut|cushion|mattress|cot)\b/, t) && !has(/roof cover|insulation/, t);
  if (!bedish && has(R.cages, t)) return p("homes", "cages");
  if (!bedish && has(R.outdoorHome, t)) return p("homes", "outdoor");
  if (!bedish && has(R.indoorHome, t)) return p("homes", "indoor");
  if (has(R.bedCover, t)) return p("beds", "blankets");
  if (has(R.coolingBed, t)) return p("beds", "cooling-beds");
  if (has(R.coolingMat, t)) return p("beds", "cooling-mats");
  if (has(R.elevated, t) && has(R.bed, t + " cot")) return p("beds", "elevated");
  if (has(R.blanket, t) && !has(R.bed, t)) return p("beds", "blankets");
  if (has(R.bed, t)) return p("beds", "beds");
  if (has(R.mat, t) && !has(/snuffle|lick|yoga|training/, t)) return p("beds", "mats");
  const toy = toyPlacement(t);
  if (toy && !has(/^$/, t)) return toy;
  if (has(R.food, t)) return p("food", "food");
  void description;
  return null;
}

const SP: [Species, RegExp][] = [
  ["dogs", /\b(dogs?|puppy|puppies|pup|canine)\b|כלב/],
  ["cats", /\b(cats?|kittens?|kitty|feline)\b|חתול/],
  ["rodents", /\b(hamsters?|guinea pigs?|gerbils?|chinchillas?|rabbits?|bunny|bunnies|rats?|ferrets?|small animals?|small pets)\b|אוגר|ארנב|שרקן|מכרסמ/],
  ["birds", /\b(birds?|parrots?|budgie|cockatiel|canary|parakeet)\b|תוכי|ציפור/],
  ["fish", /\b(aquarium|betta|goldfish|fish tank)\b|אקווריום/],
];
const LARGE_DOG_GEAR = /\b(large|xl|xxl|x-large|giant|big|heavy[- ]duty|tactical)\b|\b\d{2,3}\s?(kg|lbs?)\b|retractable|crate|kennel|playpen/;

/**
 * מינים: רק לפי עדות מפורשת בכותרת/תיאור. בלי עדות: נשארים המינים הקיימים (מקור החיפוש).
 * מכרסמים ("small-pets") לא נוספים לציוד כלבים גדול/כבד, גם אם מוזכרת מילה כללית.
 */
export function detectSpecies(title: string, description: string | null | undefined, existing: string[] = []): Species[] {
  const t = norm(title, description);
  const found = SP.filter(([, re]) => re.test(t)).map(([s]) => s);
  let out = found.length ? [...found] : (existing.filter((e): e is Species => SP.some(([s]) => s === e)));
  if (out.includes("rodents") && out.includes("dogs") && has(LARGE_DOG_GEAR, norm(title))) out = out.filter((s) => s !== "rodents");
  return [...new Set(out)];
}

const FEATURE_RULES: [string, RegExp][] = [
  ["gps", /\bgps\b/], ["4g", /\b4g\b|\blte\b/], ["camera", /\bcamera\b|מצלמה/], ["wifi", /wi-?fi|וייפיי|ווי\s?פיי/],
  ["bluetooth", /bluetooth|בלוטות/], ["led", /\bled\b|נורית/], ["usb", /\busb\b|type-?c/],
  ["rechargeable", /rechargeable|usb (charging|charge)|type-?c (charging|rechargeable)|wireless recharge|נטען/],
  ["waterproof", /waterproo?f|water[- ]resistant|\bip6\d\b|עמיד\s+במים|אטום\s+למים/],
  ["automatic", /\bautomatic\b|אוטומטי/], ["adjustable", /\badjustable\b|מתכוונן/], ["reflective", /\breflective\b|רפלקטיבי/],
  ["foldable", /\b(foldable|collapsible|folding)\b|מתקפל/], ["no-pull", /no[- ]pull|anti[- ]pull|נגד משיכה|ללא משיכה/], ["anti-slip", /non[- ]?slip|anti[- ]?slip|מונע החלקה/],
];
/** תכונות רק כשיש עדות בטקסט (כותרת/תיאור/מפרט). מחליף תכונות ישנות שלא נתמכות. */
export function verifiedFeatures(...texts: (string | null | undefined)[]): string[] {
  const t = norm(...texts);
  return FEATURE_RULES.filter(([, re]) => re.test(t)).map(([k]) => k);
}

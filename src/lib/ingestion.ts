import type { Product, SpecRow, CategoryId } from '@/types';
import { monetizeUrl, loadAffiliateConfig, type AffiliateConfig } from './affiliate';
import * as XLSX from 'xlsx';

/**
 * Raw product data that may come from CSV, link parsing, or AI extraction.
 * All fields are optional — the normalizer fills gaps with professional fallbacks.
 */
export interface RawProductData {
  name?: string;
  nameHe?: string;
  brand?: string;
  price?: number | string;
  originalPrice?: number | string;
  rating?: number | string;
  reviewCount?: number | string;
  image?: string;
  description?: string;
  descriptionHe?: string;
  specs?: SpecRow[];
  colors?: string[];
  affiliateUrl?: string;
  category?: string;
  subcategory?: string;
  tags?: string[];
}

export interface NormalizationResult {
  product: Omit<Product, 'id' | 'clicks' | 'reviews'>;
  missingFields: string[];
  fallbacksApplied: string[];
  confidence: number;
}



const VALID_CATEGORIES: CategoryId[] = ['dogs', 'cats', 'rodents', 'fish', 'birds'];

/**
 * Maps free-text category labels (English or Hebrew) to valid system CategoryId.
 * Handles exact matches, substrings, and Hebrew terms from imported spreadsheets.
 */
const CATEGORY_KEYWORD_MAP: { keywords: string[]; category: CategoryId }[] = [
  { category: 'dogs', keywords: ['dog', 'dogs', 'puppy', 'puppies', 'canine', 'כלב', 'כלבים', 'גור', 'גורים', 'כלבלב'] },
  { category: 'cats', keywords: ['cat', 'cats', 'kitten', 'kittens', 'feline', 'חתול', 'חתולים', 'חתולה', 'חתלתול', 'גורת', 'גורות'] },
  { category: 'rodents', keywords: ['rodent', 'rodents', 'hamster', 'gerbil', 'guinea pig', 'mouse', 'mice', 'rat', 'rats', 'rabbit', 'chinchilla', 'מכרסם', 'מכרסמים', 'אוגן', 'שרקן', 'עכבר', 'עכברים', 'חזיר ים', 'ארנב', 'ארנבת', "צ'ינצ'ילה"] },
  { category: 'fish', keywords: ['fish', 'fishes', 'aquarium', 'aquatic', 'דג', 'דגים', 'אקווריום', 'דג נוי'] },
  { category: 'birds', keywords: ['bird', 'birds', 'parrot', 'parrots', 'cockatoo', 'canary', 'finch', 'עוף', 'עופות', 'תוכי', 'תוכים', 'ציפור', 'ציפורים', 'קנרית', 'קנארית'] },
];

function normalizeCategoryValue(value: string): CategoryId | undefined {
  const lower = value.toLowerCase().trim();
  if (!lower) return undefined;
  // Exact match against valid IDs
  if (VALID_CATEGORIES.includes(lower as CategoryId)) return lower as CategoryId;
  // Keyword match (English + Hebrew)
  for (const entry of CATEGORY_KEYWORD_MAP) {
    if (entry.keywords.some((kw) => {
      const kwLower = kw.toLowerCase();
      if (kwLower.length <= 4) return lower === kwLower || lower.includes(kwLower);
      return lower.includes(kwLower);
    })) {
      return entry.category;
    }
  }
  return undefined;
}

/**
 * Maps free-text subcategory labels to valid system subcategory IDs.
 * Falls back to undefined if no match — the normalizer will pick a default.
 */
const SUBCATEGORY_KEYWORD_MAP: { keywords: string[]; subcategory: string }[] = [
  { subcategory: 'food', keywords: ['food', 'kibble', 'nutrition', 'meal', 'chow', 'מזון', 'אוכל'] },
  { subcategory: 'toys', keywords: ['toy', 'toys', 'ball', 'squeaker', 'plush', 'צעצוע', 'צעצועים', 'כדור'] },
  { subcategory: 'beds', keywords: ['bed', 'mattress', 'nest', 'מיטה', 'מיטות', 'קן'] },
  { subcategory: 'pillows', keywords: ['pillow', 'cushion', 'כרית', 'כריות', 'כרית הגבה'] },
  { subcategory: 'covers', keywords: ['blanket', 'cover', 'mat', 'pad', 'שמיכה', 'שמיכות', 'כיסוי', 'כיסויים', 'משטח'] },
  { subcategory: 'stairs-ramps', keywords: ['stairs', 'ramp', 'steps', 'מדרגות', 'רמפה', 'רמפות', 'מדרגה'] },
  { subcategory: 'walking', keywords: ['leash', 'collar', 'harness', 'מושכה', 'קולר', 'רצועה', 'רתמה'] },
  { subcategory: 'grooming', keywords: ['shampoo', 'brush', 'grooming', 'טיפוח', 'שמפו', 'מברשת'] },
  { subcategory: 'litter', keywords: ['litter', 'חול', 'חול לחתולים', 'ארגז'] },
  { subcategory: 'play', keywords: ['scratcher', 'scratching', 'cat tree', 'cat tower', 'מגרדת', 'מגרד', 'עץ חתולים'] },
  { subcategory: 'treats', keywords: ['treat', 'snack', 'חטיף', 'חטיפים', 'חטיפי גורמה'] },
  { subcategory: 'wheels', keywords: ['wheel', 'exercise wheel', 'גלגל', 'גלגל פעילות'] },
  { subcategory: 'tunnels', keywords: ['tunnel', 'tube', 'מנהרה', 'צינור'] },
  { subcategory: 'hideouts', keywords: ['hideout', 'house', 'hut', 'cave', 'מחבוא', 'מחבואים', 'בית'] },
  { subcategory: 'bottles', keywords: ['bottle', 'sipper', 'waterer', 'בקבוק', 'בקבוק מים', 'שתייה'] },
  { subcategory: 'feeders', keywords: ['feeder', 'flake', 'pellet', 'מאכיל', 'מאכיל אוטומטי', 'פתיתים'] },
  { subcategory: 'lighting', keywords: ['light', 'lamp', 'led', 'תאורה', 'אור', 'מנורה'] },
  { subcategory: 'pumps', keywords: ['pump', 'filter', 'משאבה', 'משאבות', 'פילטר'] },
  { subcategory: 'decor', keywords: ['decor', 'ornament', 'plant', 'עיצוב', 'קישוט', 'צמח'] },
  { subcategory: 'foraging', keywords: ['foraging', 'forage', 'חיפוש מזון', 'פעילות חיפוש'] },
  { subcategory: 'swings', keywords: ['swing', 'perch', 'ladder', 'נדנדה', 'נדנדות', 'ענף', 'סולם'] },
  { subcategory: 'feeders-bird', keywords: ['feeder', 'seed', 'מאכיל', 'זרעים', 'מזון לציפורים'] },
];

function normalizeSubcategoryValue(value: string): string | undefined {
  const lower = value.toLowerCase().trim();
  if (!lower) return undefined;
  for (const entry of SUBCATEGORY_KEYWORD_MAP) {
    if (entry.keywords.some((kw) => {
      const kwLower = kw.toLowerCase();
      if (kwLower.length <= 4) return lower === kwLower;
      return lower.includes(kwLower);
    })) {
      return entry.subcategory;
    }
  }
  return undefined;
}

const VALID_SUBCATS: Partial<Record<CategoryId, string[]>> = {
  dogs: ['food', 'toys', 'beds', 'pillows', 'covers', 'stairs-ramps', 'walking', 'grooming'],
  cats: ['litter', 'play', 'treats', 'beds', 'pillows', 'covers', 'stairs-ramps'],
  rodents: ['wheels', 'tunnels', 'hideouts', 'bottles'],
  fish: ['feeders', 'lighting', 'pumps', 'decor'],
  birds: ['foraging', 'swings', 'feeders-bird'],
};

/**
 * Keyword rules for inferring category + subcategory from product text.
 * Evaluated in order — first match wins. Keywords are matched as substrings
 * (case-insensitive) against the combined name + description + tags text.
 */
interface CategoryRule {
  category: CategoryId;
  subcategory: string;
  keywords: string[];
}

const CATEGORY_RULES: CategoryRule[] = [
  // ── Dogs: Food ──
  { category: 'dogs', subcategory: 'food', keywords: ['dog food', 'kibble', 'dry food', 'wet food', 'dog treat', 'dog snack', 'dental stick', 'dog biscuit', 'puppy food', 'dog kibble', 'dog jerky', 'dog meal', 'dog chow', 'dog nutrition'] },
  // ── Dogs: Beds (מיטות) — actual beds only ──
  { category: 'dogs', subcategory: 'beds', keywords: ['dog bed', 'pet bed', 'orthopedic dog', 'calming bed', 'donut bed', 'cave bed', 'orthopedic bed', 'memory foam bed', 'heated bed', 'dog mattress', 'dog nest', 'nesting bed'] },
  // ── Dogs: Pillows & Cushions (כריות) ──
  { category: 'dogs', subcategory: 'pillows', keywords: ['dog pillow', 'pet pillow', 'dog cushion', 'pet cushion', 'cushion bed', 'bolster pillow', 'neck pillow', 'head rest pillow'] },
  // ── Dogs: Covers & Blankets (כיסויים / שמיכות) ──
  { category: 'dogs', subcategory: 'covers', keywords: ['dog blanket', 'pet blanket', 'dog mat', 'pet mat', 'cooling mat', 'heating pad', 'dog pad', 'pet pad', 'furniture cover', 'seat cover', 'car seat cover', 'loveseat cover', 'sofa cover'] },
  // ── Dogs: Stairs & Ramps (מדרגות / רמפות) ──
  { category: 'dogs', subcategory: 'stairs-ramps', keywords: ['dog stairs', 'pet stairs', 'dog ramp', 'pet ramp', 'dog steps', 'pet steps', 'bed ramp', 'couch ramp', 'car ramp', 'stairs for dogs', 'ramp for dogs'] },
  // ── Dogs: Toys ──
  { category: 'dogs', subcategory: 'toys', keywords: ['dog toy', 'chew toy', 'rope toy', 'ball toy', 'fetch toy', 'squeaky', 'plush toy', 'tug toy', 'dog ball', 'frisbee', 'pet toy', 'plush pet', 'interactive toy', 'dog squeaker', 'dog rope', 'ball for dogs'] },
  // ── Dogs: Walking ──
  { category: 'dogs', subcategory: 'walking', keywords: ['dog leash', 'dog lead', 'dog collar', 'dog harness', 'retractable leash', 'poop bag', 'waste bag', 'seatbelt dog', 'pet leash', 'pet collar', 'pet harness', 'retractable', 'seatbelt pet', 'leash', 'collar', 'harness', 'dog lead', 'dog muzzle', 'dog tag'] },
  // ── Dogs: Grooming ──
  { category: 'dogs', subcategory: 'grooming', keywords: ['dog shampoo', 'dog brush', 'nail clipper', 'furminator', 'grooming glove', 'pet wipe', 'dog conditioner', 'pet shampoo', 'pet brush', 'grooming glove', 'pet nail', 'dog comb', 'dog de-shedding', 'pet clippers'] },

  // ── Cats: Food ──
  { category: 'cats', subcategory: 'food', keywords: ['cat food', 'cat treat', 'cat snack', 'kitten food', 'wet cat food', 'dry cat food', 'catnip', 'cat kibble', 'cat jerky', 'cat meal'] },
  // ── Cats: Beds (מיטות) — actual beds only ──
  { category: 'cats', subcategory: 'beds', keywords: ['cat bed', 'cat cave', 'cat hammock', 'window perch', 'cat mattress', 'cat nest', 'wool felt pod', 'cat pod'] },
  // ── Cats: Pillows & Cushions (כריות) ──
  { category: 'cats', subcategory: 'pillows', keywords: ['cat pillow', 'cat cushion', 'bolster pillow', 'neck pillow'] },
  // ── Cats: Covers & Blankets (כיסויים / שמיכות) ──
  { category: 'cats', subcategory: 'covers', keywords: ['cat blanket', 'cat mat', 'cat pad', 'cooling mat', 'heating pad', 'furniture cover', 'seat cover'] },
  // ── Cats: Stairs & Ramps (מדרגות / רמפות) ──
  { category: 'cats', subcategory: 'stairs-ramps', keywords: ['cat stairs', 'pet stairs', 'cat ramp', 'pet ramp', 'cat steps', 'pet steps', 'bed ramp', 'couch ramp'] },
  // ── Cats: Play ──
  { category: 'cats', subcategory: 'play', keywords: ['cat toy', 'cat teaser', 'cat wand', 'cat tunnel', 'cat ball', 'feather toy', 'laser toy', 'catnip toy', 'mouse toy', 'cat scratcher', 'scratching post', 'cat tree', 'cat tower', 'cat condo'] },
  // ── Cats: Litter ──
  { category: 'cats', subcategory: 'litter', keywords: ['cat litter', 'litter box', 'litter scoop', 'litter mat', 'cat litter tray', 'self-cleaning litter', 'cat litter pan'] },
  // ── Cats: Treats ──
  { category: 'cats', subcategory: 'treats', keywords: ['cat treat', 'cat snack', 'dental treat cat', 'lickable treat', 'cat paste', 'cat dental', 'cat chew treat'] },

  // ── Rodents ──
  { category: 'rodents', subcategory: 'wheels', keywords: ['hamster wheel', 'exercise wheel', 'running wheel', 'gerbil wheel', 'mouse wheel', 'silent wheel', 'hamster spinner'] },
  { category: 'rodents', subcategory: 'tunnels', keywords: ['hamster tunnel', 'gerbil tunnel', 'tube tunnel', 'play tunnel', 'small pet tunnel', 'hamster tube'] },
  { category: 'rodents', subcategory: 'hideouts', keywords: ['hamster hideout', 'hamster house', 'gerbil hideout', 'small pet hut', 'hamster nest', 'sleeping hut', 'hamster cave', 'gerbil house', 'mouse house'] },
  { category: 'rodents', subcategory: 'bottles', keywords: ['water bottle', 'hamster bottle', 'guinea pig bottle', 'sipper bottle', 'small pet water', 'hamster waterer'] },

  // ── Fish ──
  { category: 'fish', subcategory: 'feeders', keywords: ['fish food', 'aquarium food', 'fish feeder', 'flake food', 'pellet fish', 'auto feeder', 'fish treat', 'fish flakes', 'fish pellets'] },
  { category: 'fish', subcategory: 'lighting', keywords: ['aquarium light', 'fish tank light', 'led aquarium', 'aquarium lamp', 'aquarium led'] },
  { category: 'fish', subcategory: 'pumps', keywords: ['aquarium pump', 'air pump', 'water pump', 'filter pump', 'fish tank filter', 'powerhead', 'aquarium filter', 'fish tank pump'] },
  { category: 'fish', subcategory: 'decor', keywords: ['aquarium decor', 'fish tank decor', 'aquarium ornament', 'fish tank plant', 'aquarium cave', 'fish hideout', 'aquarium plant', 'fish tank ornament'] },

  // ── Birds ──
  { category: 'birds', subcategory: 'foraging', keywords: ['bird toy', 'bird foraging', 'parrot toy', 'bird chew', 'bird puzzle', 'bird swing toy', 'bird ladder', 'bird rope', 'parrot chew'] },
  { category: 'birds', subcategory: 'swings', keywords: ['bird swing', 'parrot swing', 'bird perch', 'bird ladder', 'bird rope', 'parrot perch'] },
  { category: 'birds', subcategory: 'feeders-bird', keywords: ['bird feeder', 'bird food', 'bird seed', 'parrot food', 'bird water bowl', 'bird treat', 'bird dish', 'bird cup'] },

  // ── Generic standalone keywords (no animal prefix) ──
  // Stairs & Ramps (checked before beds — more specific)
  { category: 'dogs', subcategory: 'stairs-ramps', keywords: ['stairs', 'ramp', 'steps'] },
  // Covers & Blankets (checked before beds — more specific)
  { category: 'dogs', subcategory: 'covers', keywords: ['blanket', 'mat', 'pad', 'cover', 'cooling mat', 'heating pad'] },
  // Pillows & Cushions (checked before beds — more specific)
  { category: 'dogs', subcategory: 'pillows', keywords: ['pillow', 'cushion'] },
  // Beds/comfort items default to dogs unless cat/rodent/fish/bird is mentioned
  { category: 'dogs', subcategory: 'beds', keywords: ['bed', 'mattress', 'nest', 'nesting'] },
  // Food/treats default to dogs
  { category: 'dogs', subcategory: 'food', keywords: ['food', 'treat', 'snack', 'biscuit', 'kibble', 'jerky', 'chow', 'nutrition', 'wet food', 'dry food'] },
  // Toys default to dogs
  { category: 'dogs', subcategory: 'toys', keywords: ['toy', 'ball', 'squeaker', 'plush', 'rope toy', 'fetch', 'frisbee', 'squeaky'] },
  // Walking accessories default to dogs
  { category: 'dogs', subcategory: 'walking', keywords: ['leash', 'collar', 'harness', 'poop bag', 'waste bag', 'muzzle', 'seatbelt'] },
  // Grooming default to dogs
  { category: 'dogs', subcategory: 'grooming', keywords: ['shampoo', 'brush', 'comb', 'nail clipper', 'grooming', 'pet wipe', 'conditioner', 'de-shedding', 'clippers'] },
];

const ANIMAL_KEYWORDS: Partial<Record<CategoryId, string[]>> = {
  dogs: ['dog', 'dogs', 'puppy', 'puppies', 'canine', 'כלב', 'כלבים', 'גור', 'גורים'],
  cats: ['cat', 'cats', 'kitten', 'kittens', 'feline', 'חתול', 'חתולים', 'גורת'],
  rodents: ['hamster', 'gerbil', 'guinea pig', 'mouse', 'mice', 'rat', 'rats', 'chinchilla', 'rabbit', 'rodent', 'מכרסם', 'ארנב', 'אוגר', 'שרקן', 'ארנבת'],
  fish: ['fish', 'aquarium', 'fish tank', 'aquatic', 'דג', 'דגים', 'אקווריום'],
  birds: ['bird', 'birds', 'parrot', 'parrots', 'cockatoo', 'macaw', 'conure', 'canary', 'finch', 'ציפור', 'תוכי', 'תוכים', 'עוף', 'עופות'],
};

function detectAnimal(text: string): CategoryId | null {
  const lower = text.toLowerCase();
  for (const [animal, keywords] of Object.entries(ANIMAL_KEYWORDS)) {
    if (keywords.some((kw) => {
      if (kw.includes(' ')) return lower.includes(kw);
      const re = new RegExp(`\\b${kw}\\b`, 'i');
      return re.test(lower);
    })) {
      return animal as CategoryId;
    }
  }
  return null;
}

/**
 * Infer category + subcategory from product text (name, description, tags).
 * Two-phase: first detect the animal, then match subcategory keywords
 * only within that animal's rules (or all rules if no animal detected).
 * Returns null if no rule matches.
 */
function inferCategory(text: string): { category: CategoryId; subcategory: string } | null {
  const lower = text.toLowerCase();
  const animal = detectAnimal(lower);

  const rules = animal
    ? CATEGORY_RULES.filter((r) => r.category === animal)
    : CATEGORY_RULES;

  for (const rule of rules) {
    if (rule.keywords.some((kw) => {
      if (kw.includes(' ')) return lower.includes(kw);
      if (kw.length <= 5) {
        const re = new RegExp(`\\b${kw}\\b`, 'i');
        return re.test(lower);
      }
      return lower.includes(kw);
    })) {
      return { category: rule.category, subcategory: rule.subcategory };
    }
  }
  return null;
}



/**
 * The core data normalization middleware.
 * Takes any raw product data (from CSV, link, or AI parser) and guarantees
 * a complete, valid Product object that will never break the UI.
 */
export function normalizeProduct(raw: RawProductData, index: number = 0): NormalizationResult {
  const missingFields: string[] = [];
  const fallbacksApplied: string[] = [];

  // --- Name (bilingual) ---
  let name = (raw.name || '').trim();
  if (!name) {
    name = `Product #${index + 1}`;
    missingFields.push('name');
    fallbacksApplied.push('name');
  }

  let nameHe = (raw.nameHe || '').trim();
  if (!nameHe) {
    // Use the real product name as Hebrew fallback instead of a generic placeholder
    nameHe = name;
    if (!missingFields.includes('nameHe')) missingFields.push('nameHe');
    fallbacksApplied.push('nameHe');
  }

  // --- Brand ---
  let brand = (raw.brand || '').trim();
  if (!brand) {
    brand = '';
    fallbacksApplied.push('brand');
  }

  // --- Price ---
  let price: number;
  const parsedPrice = parsePriceString(raw.price);
  if (parsedPrice !== undefined) {
    price = Math.round(parsedPrice * 100) / 100;
  } else {
    price = 0;
    missingFields.push('price');
    fallbacksApplied.push('price');
  }

  // --- Original Price ---
  let originalPrice: number | undefined;
  const parsedOrig = parsePriceString(raw.originalPrice);
  if (parsedOrig !== undefined && parsedOrig > price) {
    originalPrice = Math.round(parsedOrig * 100) / 100;
  }

  // --- Rating ---
  let rating: number;
  const parsedRating = typeof raw.rating === 'string' ? parseFloat(raw.rating) : raw.rating;
  if (parsedRating !== undefined && !isNaN(parsedRating) && parsedRating >= 0 && parsedRating <= 5) {
    rating = Math.round(parsedRating * 10) / 10;
  } else {
    rating = 4.5;
    fallbacksApplied.push('rating');
  }

  // --- Review Count ---
  let reviewCount: number;
  const parsedReviews = typeof raw.reviewCount === 'string' ? parseInt(raw.reviewCount) : raw.reviewCount;
  if (parsedReviews !== undefined && !isNaN(parsedReviews) && parsedReviews >= 0) {
    reviewCount = parsedReviews;
  } else {
    reviewCount = 0;
    fallbacksApplied.push('reviewCount');
  }

  // --- Image ---
  let image = (raw.image || '').trim();
  if (!image || !isValidUrl(image)) {
    image = '';
    missingFields.push('image');
    fallbacksApplied.push('image');
  }

  // --- Description (bilingual) ---
  let description = (raw.description || '').trim();
  if (!description) {
    description = '';
    missingFields.push('description');
    fallbacksApplied.push('description');
  }

  let descriptionHe = (raw.descriptionHe || '').trim();
  if (!descriptionHe || descriptionHe.length < 20) {
    // Use the real description as Hebrew fallback instead of a generic placeholder
    descriptionHe = description;
    if (!missingFields.includes('descriptionHe')) missingFields.push('descriptionHe');
    fallbacksApplied.push('descriptionHe');
  }

  // --- Specs ---
  let specs: SpecRow[];
  if (raw.specs && raw.specs.length >= 1) {
    specs = raw.specs.filter(s => s.label && s.value).map(s => ({
      label: s.label.trim(),
      value: s.value.trim(),
    }));
  } else {
    specs = [];
    fallbacksApplied.push('specs');
  }

  // --- Colors & Sizes (extracted from product text) ---
  const descText = [raw.name || '', raw.nameHe || '', raw.description || '', raw.descriptionHe || ''].join(' ');
  let colors: string[];
  if (raw.colors && raw.colors.length > 0) {
    colors = raw.colors.filter(c => c.trim().length > 0);
  } else {
    colors = extractColors(descText);
  }
  if (colors.length === 0) {
    fallbacksApplied.push('colors');
  }

  const variants = extractSizes(descText);
  if (variants.length === 0) {
    fallbacksApplied.push('variants');
  }

  // --- Affiliate URL ---
  let affiliateUrl = (raw.affiliateUrl || '').trim();
  if (!affiliateUrl || !isValidUrl(affiliateUrl)) {
    affiliateUrl = '';
    missingFields.push('affiliateUrl');
    fallbacksApplied.push('affiliateUrl');
  }

  // --- Category ---
  let category: CategoryId;
  let subcategory: string;

  // Build combined text for keyword inference
  const combinedText = [
    raw.name || '',
    raw.nameHe || '',
    raw.description || '',
    raw.descriptionHe || '',
    raw.tags ? raw.tags.join(' ') : '',
    raw.subcategory || '',
  ].join(' ');

  const inferred = inferCategory(combinedText);

  if (inferred) {
    // Inference from product text is most reliable — always prefer it.
    // XLS category columns are frequently wrong (e.g. "food" for a dog bed).
    category = inferred.category;
    subcategory = inferred.subcategory;
    if (!raw.category || raw.category !== inferred.category) {
      if (!raw.category) missingFields.push('category');
      fallbacksApplied.push('category');
    }
    if (!raw.subcategory) fallbacksApplied.push('subcategory');
  } else if (raw.category && VALID_CATEGORIES.includes(raw.category as CategoryId)) {
    // No inference match, but the feed provided a valid category
    category = raw.category as CategoryId;
    if (raw.subcategory && (VALID_SUBCATS[category] ?? []).includes(raw.subcategory)) {
      subcategory = raw.subcategory;
    } else {
      subcategory = (VALID_SUBCATS[category] ?? [''])[0]!;
      if (!raw.subcategory) fallbacksApplied.push('subcategory');
    }
  } else {
    category = 'dogs';
    subcategory = (VALID_SUBCATS[category] ?? [''])[0]!;
    missingFields.push('category');
    fallbacksApplied.push('category');
    fallbacksApplied.push('subcategory');
  }

  // --- Tags ---
  let tags: string[];
  if (raw.tags && raw.tags.length > 0) {
    tags = raw.tags.filter(t => t.trim().length > 0);
  } else {
    tags = [category];
    fallbacksApplied.push('tags');
  }

  // --- Confidence score ---
  const totalFields = 14;
  const filledFields = totalFields - missingFields.length;
  const confidence = Math.round((filledFields / totalFields) * 100);

  return {
    product: {
      name,
      nameHe,
      brand,
      price,
      originalPrice,
      rating,
      reviewCount,
      image,
      description,
      descriptionHe,
      specs,
      colors,
      variants,
      affiliateUrl,
      category,
      subcategory,
      tags,
      inStock: true,
    },
    missingFields,
    fallbacksApplied,
    confidence,
  };
}

function parsePriceString(val: unknown): number | undefined {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const clean = val.replace(/[^0-9.]/g, '');
    const num = parseFloat(clean);
    return !isNaN(num) && num > 0 ? num : undefined;
  }
  return undefined;
}

function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

const SIZE_KEYWORDS = [
  'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL',
  'Extra Small', 'Extra Large', 'Small', 'Medium', 'Large',
  'קטן', 'בינוני', 'גדול', 'קטנה', 'גדולה',
];

const COLOR_KEYWORDS = [
  'Red', 'Blue', 'Green', 'Black', 'White', 'Gray', 'Grey', 'Pink',
  'Yellow', 'Orange', 'Purple', 'Brown', 'Beige', 'Navy', 'Teal',
  'Gold', 'Silver', 'Cream', 'Ivory', 'Charcoal', 'Khaki', 'Olive',
  'Turquoise', 'Burgundy', 'Coral', 'Lavender', 'Mint', 'Rose',
  'Cozy Plush', 'Plush',
  'אדום', 'כחול', 'ירוק', 'שחור', 'לבן', 'אפור', 'ורוד', 'צהוב',
  'כתום', 'סגול', 'חום', 'בז', 'זהב', 'כסף',
];

export function extractColors(text: string): string[] {
  if (!text) return [];
  const found = new Set<string>();
  const lower = text.toLowerCase();
  for (const color of COLOR_KEYWORDS) {
    const colorLower = color.toLowerCase();
    if (lower.includes(colorLower)) {
      found.add(color);
    }
  }
  return [...found];
}

export function extractSizes(text: string): string[] {
  if (!text) return [];
  const found = new Set<string>();
  for (const size of SIZE_KEYWORDS) {
    const escaped = size.replace(/[.*+?^${}()|[\]\\]/g, (ch) => '\\' + ch);
    const re = new RegExp('\\b' + escaped + '\\b', 'i');
    if (re.test(text)) {
      found.add(size);
    }
  }
  return [...found];
}

export function inferCategoryFromFileName(fileName: string): string | undefined {
  const base = fileName.replace(/\.(xls|xlsx|csv)$/i, '').toLowerCase().trim();
  if (!base) return undefined;
  const mapped = normalizeCategoryValue(base);
  if (mapped) return mapped;
  for (const entry of CATEGORY_KEYWORD_MAP) {
    if (entry.keywords.some((kw) => {
      const kwLower = kw.toLowerCase();
      if (kwLower.length <= 4) return base === kwLower || base.includes(kwLower);
      return base.includes(kwLower);
    })) {
      return entry.category;
    }
  }
  return undefined;
}

/**
 * Wrap a raw affiliate URL with tracking IDs from the saved config.
 * Uses the universal affiliate engine for multi-platform support.
 */
export function transformAffiliateUrl(rawUrl: string, trackingId?: string): string {
  const config = loadAffiliateConfig();
  // If a specific trackingId is passed, temporarily override the custom ref
  if (trackingId) {
    config.custom.ref = trackingId;
  }
  return monetizeUrl(rawUrl, config);
}

/**
 * Wrap a raw affiliate URL with tracking IDs from an explicit config.
 * Used by the ingestion hub when config is already loaded in state.
 */
export function transformAffiliateUrlWithConfig(rawUrl: string, config: AffiliateConfig): string {
  return monetizeUrl(rawUrl, config);
}

/**
 * Parse CSV text (comma or tab separated) into rows.
 * Returns header row + data rows.
 */
export interface CsvParseResult {
  headers: string[];
  rows: Record<string, string>[];
}

export function parseCsv(csvText: string): CsvParseResult {
  const text = csvText.trim();
  if (!text) return { headers: [], rows: [] };

  // Detect delimiter (tab or comma)
  const firstLine = text.split('\n')[0];
  const delimiter = firstLine.includes('\t') ? '\t' : ',';

  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };

  const headers = parseCsvLine(lines[0], delimiter);

  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCsvLine(lines[i], delimiter);
    const row: Record<string, string> = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] || '';
    });
    rows.push(row);
  }

  return { headers, rows };
}

function parseCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Parse an uploaded File (XLS, XLSX, or CSV) into headers + rows.
 * Uses the xlsx library for Excel formats, native parsing for CSV.
 */
export async function parseFile(file: File): Promise<CsvParseResult> {
  const fileName = file.name.toLowerCase();

  if (fileName.endsWith('.xls') || fileName.endsWith('.xlsx')) {
    // Parse Excel file using xlsx library
    const arrayBuffer = await file.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });

    // Use the first sheet
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) return { headers: [], rows: [] };

    const sheet = workbook.Sheets[firstSheetName];
    const jsonData = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

    if (jsonData.length === 0) return { headers: [], rows: [] };

    // Extract headers from the first row's keys
    const headers = Object.keys(jsonData[0]);

    // Convert each row to a Record<string, string>
    const rows: Record<string, string>[] = jsonData.map((row) => {
      const result: Record<string, string> = {};
      for (const key of headers) {
        const value = row[key];
        result[key] = value !== null && value !== undefined ? String(value) : '';
      }
      return result;
    });

    return { headers, rows };
  }

  // CSV file — read as text and parse
  const text = await file.text();
  return parseCsv(text);
}

/**
 * Map CSV columns to our product schema fields.
 */
export const PRODUCT_SCHEMA_FIELDS = [
  { key: 'name', label: 'Product Name (EN)', required: true },
  { key: 'nameHe', label: 'Product Name (HE)', required: false },
  { key: 'price', label: 'Price', required: true },
  { key: 'originalPrice', label: 'Original Price', required: false },
  { key: 'category', label: 'Category', required: false },
  { key: 'subcategory', label: 'Subcategory', required: false },
  { key: 'image', label: 'Image URL', required: false },
  { key: 'description', label: 'Description (EN)', required: false },
  { key: 'descriptionHe', label: 'Description (HE)', required: false },
  { key: 'affiliateUrl', label: 'Affiliate URL', required: false },
  { key: 'brand', label: 'Brand', required: false },
  { key: 'tags', label: 'Tags (comma separated)', required: false },
] as const;

export type SchemaFieldKey = typeof PRODUCT_SCHEMA_FIELDS[number]['key'];

/**
 * Convert a CSV row (with mapped columns) into RawProductData.
 */
export function csvRowToRaw(
  row: Record<string, string>,
  mapping: Record<string, SchemaFieldKey>
): RawProductData {
  const raw: RawProductData = {};

  for (const [csvColumn, schemaField] of Object.entries(mapping)) {
    const value = row[csvColumn] || '';
    switch (schemaField) {
      case 'name': raw.name = value; break;
      case 'nameHe': raw.nameHe = value; break;
      case 'price': raw.price = value; break;
      case 'originalPrice': raw.originalPrice = value; break;
      case 'category': {
        const mapped = normalizeCategoryValue(value);
        raw.category = mapped || value.toLowerCase().trim();
        break;
      }
      case 'subcategory': {
        const mapped = normalizeSubcategoryValue(value);
        raw.subcategory = mapped || value.toLowerCase().trim();
        break;
      }
      case 'image': raw.image = value; break;
      case 'description': raw.description = value; break;
      case 'descriptionHe': raw.descriptionHe = value; break;
      case 'affiliateUrl': raw.affiliateUrl = value; break;
      case 'brand': raw.brand = value; break;
      case 'tags': raw.tags = value.split(',').map(t => t.trim()).filter(Boolean); break;
    }
  }

  return raw;
}

/**
 * AI-powered smart parser.
 * Simulates AI extraction from raw text or URL by detecting patterns.
 * In production, this would call an LLM API; here we use heuristic extraction.
 */
export interface AiParseResult {
  raw: RawProductData;
  extractedFields: string[];
  confidence: number;
  source: 'url' | 'text';
}

export function aiSmartParse(input: string): AiParseResult {
  const text = input.trim();
  if (!text) return { raw: {}, extractedFields: [], confidence: 0, source: 'text' };

  const extractedFields: string[] = [];
  const raw: RawProductData = {};

  // Detect if input is a URL
  const isUrl = isValidUrl(text);
  const source: 'url' | 'text' = isUrl ? 'url' : 'text';

  if (isUrl) {
    raw.affiliateUrl = text;
    extractedFields.push('affiliateUrl');

    // Try to extract product ID from URL for a generated name
    const url = new URL(text);
    const pathParts = url.pathname.split('/').filter(Boolean);
    const itemId = pathParts.find(p => /^\d+$/.test(p));

    // Generate a name from URL path
    const slug = pathParts[pathParts.length - 1] || 'product';
    const nameFromSlug = slug
      .replace(/[-_]/g, ' ')
      .replace(/\.\w+$/, '')
      .replace(/\b\w/g, c => c.toUpperCase())
      .substring(0, 60);

    if (nameFromSlug) {
      raw.name = nameFromSlug;
      extractedFields.push('name');
    }

    // Detect platform for brand
    if (url.hostname.includes('aliexpress')) raw.brand = 'AliExpress';
    else if (url.hostname.includes('temu')) raw.brand = 'Temu';
    else raw.brand = 'Online Retailer';
    extractedFields.push('brand');

    // Detect category from URL or path
    const lowerText = text.toLowerCase();
    if (lowerText.includes('dog') || lowerText.includes('puppy')) raw.category = 'dogs';
    else if (lowerText.includes('cat') || lowerText.includes('kitten')) raw.category = 'cats';
    else if (lowerText.includes('fish') || lowerText.includes('aquarium')) raw.category = 'fish';
    else if (lowerText.includes('bird') || lowerText.includes('parrot')) raw.category = 'birds';
    else if (lowerText.includes('hamster') || lowerText.includes('rodent')) raw.category = 'rodents';
    if (raw.category) extractedFields.push('category');
  } else {
    // Raw text parsing — extract structured data from patterns

    // Extract title: first line or text before first period if short
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.length > 0 && lines[0].length < 120) {
      raw.name = lines[0];
      extractedFields.push('name');
    } else if (text.length > 0) {
      // Use first sentence
      const firstSentence = text.split(/[.!]/)[0];
      if (firstSentence && firstSentence.length < 120) {
        raw.name = firstSentence.trim();
        extractedFields.push('name');
      }
    }

    // Extract price: look for $XX.XX or XX.XX patterns
    const priceMatch = text.match(/\$?(\d+\.?\d{0,2})\b/);
    if (priceMatch) {
      const price = parseFloat(priceMatch[1]);
      if (price > 0 && price < 10000) {
        raw.price = price;
        extractedFields.push('price');
      }
    }

    // Extract URL from text
    const urlMatch = text.match(/https?:\/\/[^\s]+/);
    if (urlMatch) {
      raw.affiliateUrl = urlMatch[0];
      extractedFields.push('affiliateUrl');
    }

    // Extract image URL
    const imgMatch = text.match(/(https?:\/\/[^\s]+\.(?:jpg|jpeg|png|webp|gif))/i);
    if (imgMatch) {
      raw.image = imgMatch[0];
      extractedFields.push('image');
    }

    // Extract description: text after the first line, or the full text if short
    if (lines.length > 1) {
      const descLines = lines.slice(1).join(' ');
      if (descLines.length > 20) {
        raw.description = descLines.substring(0, 500);
        extractedFields.push('description');
      }
    } else if (text.length > 50 && raw.name) {
      raw.description = text.substring(0, 500);
      extractedFields.push('description');
    }

    // Extract specs: look for "Label: Value" patterns
    const specMatches = text.matchAll(/(?:^|\n)\s*([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s*[:：]\s*(.+?)(?=\n|$)/g);
    const specs: SpecRow[] = [];
    for (const match of specMatches) {
      const label = match[1].trim();
      const value = match[2].trim();
      if (label && value && label.length < 30 && value.length < 100) {
        specs.push({ label, value });
      }
    }
    if (specs.length >= 2) {
      raw.specs = specs;
      extractedFields.push('specs');
    }

    // Extract category from keywords
    const lowerText = text.toLowerCase();
    if (lowerText.includes('dog') || lowerText.includes('canine')) raw.category = 'dogs';
    else if (lowerText.includes('cat') || lowerText.includes('feline')) raw.category = 'cats';
    else if (lowerText.includes('fish') || lowerText.includes('aquarium')) raw.category = 'fish';
    else if (lowerText.includes('bird') || lowerText.includes('parrot')) raw.category = 'birds';
    else if (lowerText.includes('hamster') || lowerText.includes('rodent') || lowerText.includes('gerbil')) raw.category = 'rodents';
    if (raw.category) extractedFields.push('category');

    // Extract colors
    const colorMatch = text.match(/(?:colors?|colours?)\s*[:：]\s*(.+?)(?=\n|$)/i);
    if (colorMatch) {
      raw.colors = colorMatch[1].split(/[,/]/).map(c => c.trim()).filter(Boolean);
      if (raw.colors.length > 0) extractedFields.push('colors');
    }

    // Extract brand
    const brandMatch = text.match(/(?:brand|manufacturer)\s*[:：]\s*(.+?)(?=\n|$)/i);
    if (brandMatch) {
      raw.brand = brandMatch[1].trim();
      extractedFields.push('brand');
    }

    // Extract tags from hashtags
    const tagMatches = text.match(/#(\w+)/g);
    if (tagMatches) {
      raw.tags = tagMatches.map(t => t.substring(1).toLowerCase());
      extractedFields.push('tags');
    }
  }

  const confidence = Math.round((extractedFields.length / 10) * 100);

  return { raw, extractedFields, confidence, source };
}

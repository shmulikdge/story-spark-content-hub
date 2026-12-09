// מאפייני סינון נטולי תלויות. עותק זהה נמצא בפונקציית fetch-aliexpress-product.

export const SHAPES = [
  { id: "round", label: "עגול" },
  { id: "rectangular", label: "מלבני" },
  { id: "square", label: "מרובע" },
  { id: "oval", label: "אליפטי" },
  { id: "house", label: "בית / מערה" },
] as const;

export const MATERIALS = [
  { id: "fabric", label: "בד" },
  { id: "plush", label: "פרוותי / פלאפי" },
  { id: "leather", label: "עור / דמוי עור" },
  { id: "foam", label: "קצף" },
  { id: "cotton", label: "כותנה" },
  { id: "wood", label: "עץ" },
  { id: "plastic", label: "פלסטיק" },
  { id: "metal", label: "מתכת" },
  { id: "wicker", label: "קש / נצרים" },
] as const;

export type ShapeId = (typeof SHAPES)[number]["id"];
export type MaterialId = (typeof MATERIALS)[number]["id"];

export interface ProductAttributes {
  colors: string[];
  shapes: ShapeId[];
  materials: MaterialId[];
}

export const getShape = (id?: string) => SHAPES.find((s) => s.id === id);
export const getMaterial = (id?: string) => MATERIALS.find((m) => m.id === id);

const SHAPE_RULES: Array<[ShapeId, RegExp]> = [
  ["round", /\b(round|circular|circle|donut|doughnut)\b|עגול|עגולה/i],
  ["rectangular", /\b(rectangular|rectangle|oblong)\b|מלבני|מלבנית/i],
  ["square", /\bsquare\b|מרובע|מרובעת/i],
  ["oval", /\b(oval|elliptical|ellipse)\b|אליפטי|אליפטית/i],
  ["house", /\b(cave|igloo|hooded|enclosed|tent|teepee|house shaped|pet house|cat house|dog house)\b|מערה|ביתן|אוהל/i],
];

const MATERIAL_RULES: Array<[MaterialId, RegExp]> = [
  ["plush", /\b(plush|fleece|fluffy|faux fur|velvet|corduroy|sherpa)\b|פרוותי|פלאפי|קטיפה/i],
  ["fabric", /\b(fabric|linen|canvas|polyester|oxford|mesh|cloth)\b|בד|פוליאסטר|קנבס/i],
  ["leather", /\b(leather|pu leather|faux leather)\b|דמוי עור|עור/i],
  ["foam", /\b(memory foam|egg crate foam|foam|sponge)\b|קצף/i],
  ["cotton", /\bcotton\b|כותנה/i],
  ["wood", /\b(wood|wooden|bamboo)\b|עץ|במבוק/i],
  ["plastic", /\b(plastic|pvc|polypropylene|acrylic)\b|פלסטיק/i],
  ["metal", /\b(metal|steel|iron|aluminum|aluminium)\b|מתכת|פלדה|אלומיניום/i],
  ["wicker", /\b(wicker|rattan|willow|straw)\b|נצרים|רattan|קש/i],
];

/** השלמה שמרנית מטקסט המוצר: רק ביטויים מפורשים, בלי ניחושים. */
export function inferAttributes(...texts: Array<string | null | undefined>): Omit<ProductAttributes, "colors"> {
  const text = texts.filter(Boolean).join(" ");
  return {
    shapes: SHAPE_RULES.filter(([, rule]) => rule.test(text)).map(([id]) => id),
    materials: MATERIAL_RULES.filter(([, rule]) => rule.test(text)).map(([id]) => id),
  };
}

export const mergeAttributeIds = <T extends string>(...groups: Array<readonly T[] | null | undefined>): T[] =>
  [...new Set(groups.flatMap((group) => group ?? []))];

import { streamResponse } from "npm:@lovable.dev/ai-gateway@0.1.22";
import { MATERIALS, SHAPES, type MaterialId, type ProductAttributes, type ShapeId } from "./attributes.ts";
import { colorFromName } from "./colors.ts";

const COLORS = ["black", "white", "gray", "brown", "beige", "blue", "green", "red", "pink", "yellow", "purple", "orange"] as const;
const SHAPE_IDS = SHAPES.map((s) => s.id);
const MATERIAL_IDS = MATERIALS.map((m) => m.id);

/** מקבל רק ערכים מתוך הסוגרים של החנות; פלט חופשי או לא תקין נזרק. */
export function parseAttributeJson(text: string): ProductAttributes {
  const value: unknown = JSON.parse(text);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("INVALID_AI_RESPONSE");
  const row = value as Record<string, unknown>;
  const list = (key: string): string[] => {
    const input = row[key];
    if (!Array.isArray(input) || input.some((v) => typeof v !== "string")) throw new Error("INVALID_AI_RESPONSE");
    return [...new Set(input)] as string[];
  };
  const colors = list("colors").filter((c): c is string => COLORS.includes(c as (typeof COLORS)[number]) && colorFromName(c) === c).slice(0, 3);
  const shapes = list("shapes").filter((s): s is ShapeId => SHAPE_IDS.includes(s as ShapeId));
  const materials = list("materials").filter((m): m is MaterialId => MATERIAL_IDS.includes(m as MaterialId));
  return { colors, shapes, materials };
}

/** ניתוח תמונה אחת. הקריאה מוזרמת עד סופה ואינה מבוטלת בטיימר, כדי לא לשכפל חיוב. */
export async function analyzeProductImage(input: { imageUrl: string; title: string }): Promise<ProductAttributes> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    reasoning: { effort: "low" },
    max_output_tokens: 1200,
    input: [{
      role: "user",
      content: [
        {
          type: "input_text",
          text: `Classify the main pet product in this image and its title: ${input.title.slice(0, 500)}\nReturn only the requested JSON. Ignore animals, people, packaging, backgrounds and props. colors: up to 3 dominant product colors. shapes: only clearly visible shapes. materials: include a material only when explicit in the title or reasonably identifiable visually; never guess fabric composition. Use empty arrays when uncertain.`,
        },
        { type: "input_image", image_url: input.imageUrl, detail: "low" },
      ],
    }],
    text: {
      format: {
        type: "json_schema",
        name: "pet_product_attributes",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["colors", "shapes", "materials"],
          properties: {
            colors: { type: "array", maxItems: 3, items: { type: "string", enum: COLORS } },
            shapes: { type: "array", items: { type: "string", enum: SHAPE_IDS } },
            materials: { type: "array", items: { type: "string", enum: MATERIAL_IDS } },
          },
        },
      },
    },
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  return parseAttributeJson(text);
}

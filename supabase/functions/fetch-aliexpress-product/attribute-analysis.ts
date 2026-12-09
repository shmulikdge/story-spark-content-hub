import { inferAttributes, mergeAttributeIds, type ProductAttributes } from "./attributes.ts";
import { mergeColors } from "./colors.ts";
import { MaintenanceError, type Db } from "./maintenance.ts";

export type AnalyzeImage = (input: { imageUrl: string; title: string }) => Promise<ProductAttributes>;

interface AttributeRow {
  id: string;
  title: string;
  original_title: string | null;
  description: string | null;
  image_url: string | null;
  colors: string[] | null;
  shapes: string[] | null;
  materials: string[] | null;
}

export interface AttributeSummary {
  processed: number;
  updated: number;
  analyzed: number;
  failed: number;
  withoutImage: number;
  stopped: boolean;
  nextAfter: string | null;
  hasMore: boolean;
}

/** מעבד אצווה קטנה. כשל AI עוצר את הריצה בלי לנסות שוב אוטומטית; המזהה מאפשר להמשיך מאותה נקודה. */
export async function runAttributeAnalysis(
  db: Db,
  analyze: AnalyzeImage,
  options: { after: string | null; category: string | null; limit: number },
): Promise<AttributeSummary> {
  let query = db.from("products")
    .select("id,title,original_title,description,image_url,colors,shapes,materials")
    .is("attributes_analyzed_at", null)
    .order("id")
    .limit(options.limit + 1);
  if (options.after) query = query.gt("id", options.after);
  if (options.category) query = query.eq("category", options.category);
  const { data, error } = await query;
  if (error) throw new MaintenanceError("DB_ERROR");

  const found = (data ?? []) as AttributeRow[];
  const rows = found.slice(0, options.limit);
  const summary: AttributeSummary = {
    processed: 0, updated: 0, analyzed: 0, failed: 0, withoutImage: 0,
    stopped: false, nextAfter: rows.at(-1)?.id ?? null, hasMore: found.length > rows.length,
  };

  for (const row of rows) {
    summary.processed++;
    const inferred = inferAttributes(row.original_title, row.title, row.description);
    const textColors = mergeColors(row.colors ?? [], [], row.original_title, row.title, row.description);
    const patch: Record<string, unknown> = {
      colors: textColors,
      shapes: mergeAttributeIds(row.shapes, inferred.shapes),
      materials: mergeAttributeIds(row.materials, inferred.materials),
    };
    if (row.image_url) {
      try {
        const ai = await analyze({ imageUrl: row.image_url, title: row.original_title || row.title });
        patch.colors = mergeAttributeIds(textColors, ai.colors);
        patch.shapes = mergeAttributeIds(row.shapes, inferred.shapes, ai.shapes);
        patch.materials = mergeAttributeIds(row.materials, inferred.materials, ai.materials);
        patch.attributes_analyzed_at = new Date().toISOString();
        summary.analyzed++;
      } catch (error) {
        console.error("AI attribute analysis stopped", error instanceof Error ? error.name : "Unknown");
        summary.failed++;
        summary.stopped = true;
      }
    } else {
      summary.withoutImage++;
    }

    const { data: saved, error: updateError } = await db.from("products").update(patch).eq("id", row.id).select("id");
    if (updateError) throw new MaintenanceError("DB_ERROR");
    if (!saved?.length) throw new MaintenanceError("DB_BLOCKED");
    summary.updated++;
    if (summary.stopped) break;
  }
  return summary;
}

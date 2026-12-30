import { supabase } from "@/integrations/supabase/client";

/** מרענן תמונות גלריה ופרטים מ-AliExpress (עד 20 בבקשה). כשל לא חוסם: מחזיר {updated: 0}. */
export async function refreshProductDetails(ids: string[]): Promise<{ updated: number; skipped: number }> {
  let updated = 0, skipped = 0;
  for (let i = 0; i < ids.length; i += 20) {
    const chunk = ids.slice(i, i + 20);
    const { data, error } = await supabase.functions.invoke<{ updated?: number; skipped?: number }>("refresh-product-details", { body: { productIds: chunk } });
    if (error || !data) { skipped += chunk.length; continue; }
    updated += data.updated ?? 0; skipped += data.skipped ?? 0;
  }
  return { updated, skipped };
}

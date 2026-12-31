import { supabase } from "@/integrations/supabase/client";

export type ReportResult = "ok" | "duplicate" | "rate_limited" | "invalid" | "error";

export async function reportProduct(productId: string, store: string | null, note: string): Promise<ReportResult> {
  try {
    const { data, error } = await supabase.rpc("report_product" as never, { p_product: productId, p_store: store, p_note: note.trim().slice(0, 300) || null } as never);
    if (error) return "error";
    return data === "ok" || data === "duplicate" || data === "rate_limited" || data === "invalid" ? data : "error";
  } catch { return "error"; }
}

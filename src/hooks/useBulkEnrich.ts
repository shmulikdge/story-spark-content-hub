import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { bulkEnrich, type BulkEnrichProgress } from "@/lib/bulkEnrich";
import type { Product } from "@/types/product";

export function useBulkEnrich() {
  const qc = useQueryClient();
  const [progress, setProgress] = useState<BulkEnrichProgress | null>(null);
  const ctrl = useRef<AbortController | null>(null);
  const running = progress !== null;

  const start = async (products: Product[]) => {
    if (!products.length || running) return;
    ctrl.current = new AbortController();
    setProgress({ done: 0, total: products.length, ok: 0, failed: 0 });
    const r = await bulkEnrich(products, { signal: ctrl.current.signal, onProgress: setProgress });
    setProgress(null);
    await qc.invalidateQueries({ queryKey: ["products"] });
    const msg = `הועשרו ${r.ok}, נכשלו ${r.failed}${r.done < r.total ? `, נעצר אחרי ${r.done}/${r.total}` : ""}`;
    if (r.failed) toast.error(`${msg}${r.lastError ? `: ${r.lastError}` : ""}`, { duration: 10000 }); else toast.success(msg);
  };
  return { start, cancel: () => ctrl.current?.abort(), progress, running };
}

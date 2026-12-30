import { applyEnrichment, enrichProduct } from "@/lib/enrichClient";
import { saveProduct } from "@/lib/products";
import type { Product } from "@/types/product";

export interface BulkEnrichProgress { done: number; total: number; ok: number; failed: number; current?: string; lastError?: string }
export interface BulkEnrichDeps {
  enrich?: typeof enrichProduct;
  save?: typeof saveProduct;
  sleep?: (ms: number) => Promise<void>;
  /** רווח בין קריאות. Free tier של Gemini מוגבל בקצב, ולכן ברירת המחדל איטית. */
  gapMs?: number;
  signal?: AbortSignal;
  onProgress?: (p: BulkEnrichProgress) => void;
}

/** שגיאות שלא ישתפרו בניסיון נוסף (תצורה/מפתח/הרשאה): עוצרים מיד במקום להכשיל את כל הרשימה. */
export const isFatalEnrichError = (msg: string) => /GEMINI_API_KEY|המפתח|המודל|403|הרשאה|לא פרוסה/.test(msg);
const isQuota = (msg: string) => /429|מכסת/.test(msg);

/** מוצרים שעדיין לא הועשרו. */
export const unenriched = (products: Product[]) => products.filter((p) => !p.enrichedAt);

/** מעשיר מוצרים אחד אחרי השני ושומר כל אחד. כשל במוצר אחד לא עוצר את השאר, חוץ משגיאת תצורה. */
export async function bulkEnrich(products: Product[], d: BulkEnrichDeps = {}): Promise<BulkEnrichProgress> {
  const enrich = d.enrich ?? enrichProduct, save = d.save ?? saveProduct;
  const sleep = d.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const gap = d.gapMs ?? 6500;
  const p: BulkEnrichProgress = { done: 0, total: products.length, ok: 0, failed: 0 };
  for (const [i, prod] of products.entries()) {
    if (d.signal?.aborted) break;
    p.current = prod.title; d.onProgress?.({ ...p });
    let attempts = 0;
    for (;;) {
      try {
        const e = await enrich({ title: prod.originalTitle || prod.title, description: prod.description, store: prod.source });
        await save(applyEnrichment(prod, e, prod.originalTitle || prod.title));
        p.ok++;
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message : "שגיאה";
        if (isQuota(msg) && attempts++ < 1 && !d.signal?.aborted) { await sleep(30_000); continue; }
        p.failed++; p.lastError = msg;
        if (isFatalEnrichError(msg)) { p.done++; d.onProgress?.({ ...p }); return p; }
        break;
      }
    }
    p.done++; d.onProgress?.({ ...p });
    if (i < products.length - 1 && !d.signal?.aborted) await sleep(gap);
  }
  return p;
}

import { useBulkEnrich } from "@/hooks/useBulkEnrich";
import { unenriched } from "@/lib/bulkEnrich";
import type { Product } from "@/types/product";

/** העשרת כל המוצרים שעדיין לא הועשרו, בלחיצה אחת, עם התקדמות. */
export function BulkEnrichAll({ products }: { products: Product[] }) {
  const { start, cancel, progress, running } = useBulkEnrich();
  const todo = unenriched(products);
  if (!todo.length && !running) return null;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-3 rounded-2xl border border-cream-200 bg-white px-4 py-3 text-sm" data-testid="bulk-enrich-all">
      {running && progress ? (
        <>
          <progress className="h-2 w-40" max={progress.total} value={progress.done} aria-label="התקדמות העשרה" />
          <span role="status">{progress.done}/{progress.total} · הועשרו {progress.ok}, נכשלו {progress.failed}{progress.current ? ` · ${progress.current.slice(0, 40)}` : ""}</span>
          <button className="btn-outline text-sm" onClick={cancel}>עצירה</button>
        </>
      ) : (
        <>
          <span>{todo.length} מוצרים עדיין לא הועשרו ב-AI.</span>
          <button className="btn-accent text-sm" onClick={() => void start(todo)}>העשר את כולם ב-AI</button>
        </>
      )}
    </div>
  );
}

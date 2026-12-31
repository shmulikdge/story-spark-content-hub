import { useState } from "react";
import { Flag } from "lucide-react";
import { reportProduct, type ReportResult } from "@/lib/reportClient";

const MSG: Record<ReportResult, string> = {
  ok: "תודה! הדיווח התקבל ונבדוק אותו.",
  duplicate: "כבר דיווחת על המוצר הזה היום. תודה!",
  rate_limited: "נשלחו הרבה דיווחים. נסו שוב מאוחר יותר.",
  invalid: "לא ניתן לדווח על המוצר הזה.",
  error: "השליחה נכשלה. נסו שוב בעוד רגע.",
};

/** כפתור קטן ולא בולט: דיווח על קישור שבור / אזל מהמלאי. */
export function ReportProduct({ productId, store }: { productId: string; store: string | null }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ReportResult | null>(null);
  const submit = async () => {
    setBusy(true);
    setResult(await reportProduct(productId, store, note));
    setBusy(false);
  };
  return (
    <div className="mt-4 text-xs text-forest-500" data-testid="report-product">
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 underline-offset-2 hover:underline hover:text-forest-700">
          <Flag size={12} aria-hidden /> דיווח על קישור שבור / אזל מהמלאי
        </button>
      ) : result === "ok" || result === "duplicate" ? (
        <p role="status">{MSG[result]}</p>
      ) : (
        <div className="max-w-sm space-y-2">
          <label className="block">הערה (לא חובה)
            <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2} className="mt-1 w-full rounded-lg border border-forest-200 p-2 text-sm" />
          </label>
          <div className="flex gap-2">
            <button type="button" disabled={busy} onClick={() => void submit()} className="rounded-full bg-forest-700 px-3 py-1 font-semibold text-white disabled:opacity-60">שליחת דיווח</button>
            <button type="button" onClick={() => setOpen(false)} className="px-2">ביטול</button>
          </div>
          {result && <p role="alert" className="text-red-700">{MSG[result]}</p>}
        </div>
      )}
    </div>
  );
}

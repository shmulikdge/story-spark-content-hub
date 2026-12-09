import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, PackagePlus, RefreshCw, ScanSearch } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/ui";
import {
  runCatalogCleanup,
  runCategoryImport,
  runAttributeAnalysis,
  type CleanupSummary,
  type EmptyPet,
  type ImportSummary,
} from "@/lib/aliexpress";

const PETS: Array<{ id: EmptyPet; label: string; emoji: string }> = [
  { id: "birds", label: "תוכים", emoji: "🦜" },
  { id: "rodents", label: "מכרסמים", emoji: "🐹" },
  { id: "fish", label: "דגים", emoji: "🐠" },
];

const message = (e: unknown) => (e instanceof Error ? e.message : "הפעולה נכשלה");

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-xl bg-cream-50 border border-cream-200 px-4 py-3 text-center min-w-28">
      <div className="text-2xl font-bold text-forest-800">{value}</div>
      <div className="text-xs text-forest-500">{label}</div>
    </div>
  );
}

function CleanupResult({ s }: { s: CleanupSummary }) {
  return (
    <div className="space-y-3" role="status">
      <div className="flex flex-wrap gap-2">
        <Stat value={s.duplicatesRemoved} label="כפילויות הוסרו" />
        <Stat value={s.unavailableRemoved} label={s.mode === "hide" ? "לא זמינים הוסתרו" : "לא זמינים נמחקו"} />
        <Stat value={s.activeUpdated} label="מוצרים פעילים עודכנו" />
        {s.reactivated > 0 && <Stat value={s.reactivated} label="הוחזרו לפעילות" />}
        {s.colorsFilled > 0 && <Stat value={s.colorsFilled} label="צבעים הושלמו" />}
      </div>
      <p className="text-xs text-forest-500">נבדקו מול AliExpress: {s.checked} מוצרים.</p>
      {s.mode === "delete" && (
        <p className="text-xs text-warning-700">
          המיגרציה של הסתרת מוצרים עדיין לא רצה, ולכן מוצרים לא זמינים נמחקו. הריצו את 20261207100000_catalog_cleanup.sql כדי שבפעם הבאה יוסתרו בלבד.
        </p>
      )}
      {s.unverified > 0 && <p className="text-xs text-forest-500">{s.unverified} מוצרים בלי מזהה AliExpress לא נבדקו (למשל קישור מקוצר). הוסיפו להם מזהה ידנית.</p>}
      {s.failedChecks > 0 && <p className="text-xs text-warning-700">{s.failedChecks} בדיקות נכשלו זמנית ולא נגענו במוצרים האלה.</p>}
      {s.removalSkipped && <p role="alert" className="text-sm text-error-600 font-semibold">{s.removalSkipped}</p>}
      {s.partial && <p className="text-xs text-warning-700">הפעולה נעצרה מוקדם בגלל מגבלת זמן ({s.remaining} מוצרים נשארו). הריצו שוב להמשך.</p>}
    </div>
  );
}

/** כלי תחזוקה: סנכרון וניקוי הקטלוג, וייבוא לקטגוריות שעדיין ריקות. */
export function CatalogTools() {
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [cleanup, setCleanup] = useState<CleanupSummary | null>(null);
  const [importing, setImporting] = useState<EmptyPet | null>(null);
  const [progress, setProgress] = useState("");
  const [imports, setImports] = useState<Partial<Record<EmptyPet, ImportSummary>>>({});
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<{ analyzed: number; processed: number; failed: number; withoutImage: number; stopped: boolean; complete: boolean } | null>(null);
  const busy = cleaning || importing !== null || analyzing;
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["products"] });

  const onCleanup = async () => {
    setConfirm(false);
    setCleaning(true);
    try {
      const summary = await runCatalogCleanup();
      setCleanup(summary);
      toast.success("הסנכרון הסתיים");
    } catch (e) {
      toast.error(message(e));
    } finally {
      setCleaning(false);
      void refresh();
    }
  };

  const onAnalyze = async () => {
    setAnalyzing(true);
    setAnalysis(null);
    try {
      const result = await runAttributeAnalysis((analyzed, processed) => setProgress(`${processed} מוצרים עובדו, ${analyzed} נותחו בתמונה`));
      setAnalysis(result);
      if (result.stopped) toast.error("ניתוח ה-AI נעצר. המוצרים שהושלמו נשמרו; אפשר לנסות שוב מאוחר יותר");
      else toast.success(`נותחו ${result.analyzed} מוצרים ב-AI`);
    } catch (e) {
      toast.error(message(e));
    } finally {
      setAnalyzing(false);
      setProgress("");
      void refresh();
    }
  };

  const onImport = async (pet: EmptyPet) => {
    setImporting(pet);
    try {
      const summary = await runCategoryImport(pet, (done, total) => setProgress(`${done}/${total} שאילתות`));
      setImports((prev) => ({ ...prev, [pet]: summary }));
      toast.success(`יובאו ${summary.imported} מוצרים`);
    } catch (e) {
      toast.error(message(e));
    } finally {
      setImporting(null);
      setProgress("");
      void refresh();
    }
  };

  return (
    <section className="rounded-2xl bg-white border border-cream-200 p-4 mb-6 space-y-5" aria-label="כלי תחזוקת קטלוג">
      <div className="space-y-3">
        <h2 className="font-semibold text-forest-800 flex items-center gap-2"><RefreshCw size={18} aria-hidden /> סנכרון וניקוי</h2>
        <p className="text-xs text-forest-500">
          מאחד כפילויות (לפי מזהה AliExpress, קישור או כותרת), מסתיר מוצרים שהוסרו או אזלו, ומעדכן מחיר וקישור שותפים למוצרים הפעילים.
        </p>
        <button onClick={() => setConfirm(true)} disabled={busy} className="btn-primary text-sm disabled:opacity-60">
          {cleaning && <Loader2 className="w-4 h-4 animate-spin" />} סנכרן, נקה כפילויות והסר לא זמינים
        </button>
        {cleaning && <p className="text-xs text-forest-500">הבדיקה מול AliExpress עשויה לקחת עד כדקה וחצי. אל תסגרו את העמוד.</p>}
        {cleanup && <CleanupResult s={cleanup} />}
      </div>

      <hr className="border-cream-200" />

      <div className="space-y-3">
        <h2 className="font-semibold text-forest-800 flex items-center gap-2"><ScanSearch size={18} aria-hidden /> השלמת צבע, צורה וחומר ב-AI</h2>
        <p className="text-xs text-forest-500">מנתח את תמונות המוצרים שעדיין לא נותחו ומשלים את המאפיינים לסינון. מידע מפורש בכותרת נשמר גם בלי תמונה. הזיהוי אינו מושלם, במיוחד בחומרים, ואפשר לתקן אותו בעריכת המוצר.</p>
        <button onClick={() => void onAnalyze()} disabled={busy} className="btn-outline text-sm disabled:opacity-60">
          {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ScanSearch className="w-4 h-4" />} ניתוח מוצרים חדשים בתמונות
        </button>
        {analyzing && <p className="text-xs text-forest-500" role="status">מנתח תמונות באצוות קטנות. אל תסגרו את העמוד. {progress}</p>}
        {analysis && (
          <div role="status" className="text-sm text-forest-700 space-y-1">
            <p>נותחו בתמונה: {analysis.analyzed} · עודכנו: {analysis.processed - analysis.failed} · ללא תמונה: {analysis.withoutImage}</p>
            {analysis.stopped && <p className="text-warning-700">הריצה נעצרה אחרי שגיאת AI. לא בוצעו ניסיונות חוזרים אוטומטית.</p>}
            {!analysis.complete && !analysis.stopped && <p className="text-warning-700">נותרו מוצרים לניתוח. הריצו שוב כדי להמשיך.</p>}
          </div>
        )}
      </div>

      <hr className="border-cream-200" />

      <div className="space-y-3">
        <h2 className="font-semibold text-forest-800 flex items-center gap-2"><PackagePlus size={18} aria-hidden /> ייבוא מוצרים לקטגוריות ריקות</h2>
        <p className="text-xs text-forest-500">
          שואב מוצרים מ-AliExpress לפי מילות חיפוש לכל קטגוריה, רק עם דירוג 4.5 ומעלה ולפחות 50 הזמנות, בלי כפילויות. הקטגוריה מפסיקה להיות "בקרוב" ברגע שיש בה מוצרים.
        </p>
        <div className="flex flex-wrap gap-2">
          {PETS.map((pet) => (
            <button key={pet.id} onClick={() => void onImport(pet.id)} disabled={busy} className="btn-outline text-sm disabled:opacity-60">
              {importing === pet.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <span aria-hidden>{pet.emoji}</span>} ייבוא {pet.label}
            </button>
          ))}
        </div>
        {importing && <p className="text-xs text-forest-500">שואב מוצרים, זה יכול לקחת כמה דקות. אל תסגרו את העמוד. {progress}</p>}
        {PETS.map((pet) => {
          const s = imports[pet.id];
          if (!s) return null;
          return (
            <div key={pet.id} className="rounded-xl bg-cream-50 border border-cream-200 p-3 text-sm text-forest-700 space-y-1" role="status">
              <p className="font-semibold">{pet.emoji} {pet.label}: יובאו {s.imported} מוצרים</p>
              {Object.keys(s.bySubcategory).length > 0 && (
                <p className="text-xs">{Object.entries(s.bySubcategory).map(([label, n]) => `${label} (${n})`).join(" · ")}</p>
              )}
              <p className="text-xs text-forest-500">
                נמצאו {s.found}; נפסלו בגלל איכות {s.lowQuality}; כפילויות {s.duplicates}{s.failedQueries > 0 ? `; ${s.failedQueries} שאילתות נכשלו` : ""}.
                {s.partial && " הפעולה נעצרה לפני סיום כל השאילתות, הריצו שוב להמשך."}
              </p>
              {s.imported === 0 && <p className="text-xs text-warning-700">לא יובאו מוצרים. ייתכן שאין תוצאות שעומדות בסף האיכות, או שכבר יובאו.</p>}
            </div>
          );
        })}
        <p className="text-xs text-forest-400">כותרות באנגלית מקבלות כותרת עברית בסיסית. מומלץ לעבור עליהן ולתרגם בעריכה.</p>
      </div>

      {confirm && (
        <ConfirmDialog
          text="להריץ סנכרון? כפילויות יימחקו לצמיתות ומוצרים שאינם זמינים יוסתרו מהאתר."
          confirmLabel="הרצה"
          onCancel={() => setConfirm(false)}
          onConfirm={() => void onCleanup()}
        />
      )}
    </section>
  );
}

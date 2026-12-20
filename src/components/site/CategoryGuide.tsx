import { CheckCircle2, ChevronDown } from "lucide-react";
import { guideFor } from "@/data/categoryGuides";

/** מדריך קנייה + שאלות נפוצות בתחתית עמוד החנות (רק כשאין סינון לקטגוריה או לתת-קטגוריה). */
export function CategoryGuide({ pet, category, sub }: { pet?: string; category?: string; sub?: string }) {
  if (category || sub) return null;
  const guide = guideFor(pet);
  if (!guide) return null;
  return (
    <section aria-labelledby="guide-h" className="mt-14 max-w-3xl" data-testid="category-guide">
      <h2 id="guide-h" className="font-display text-xl font-semibold text-forest-800">{guide.heading}</h2>
      <p className="mt-2 text-forest-600 leading-relaxed">{guide.intro}</p>
      <h3 className="mt-5 font-semibold text-forest-800">על מה כדאי לבדוק לפני הקנייה</h3>
      <ul className="mt-2 space-y-1.5">
        {guide.checklist.map((c) => (
          <li key={c} className="flex gap-2 text-forest-700 text-sm"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-forest-500" aria-hidden />{c}</li>
        ))}
      </ul>
      <h3 className="mt-6 font-semibold text-forest-800">שאלות נפוצות</h3>
      <div className="mt-2 divide-y divide-cream-200 rounded-2xl border border-cream-200 bg-white">
        {guide.faq.map((f) => (
          <details key={f.q} className="group p-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium text-forest-800">
              {f.q}
              <ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-forest-600">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

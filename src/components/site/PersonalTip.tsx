import { Lightbulb } from "lucide-react";

/** תיבת "טיפ אישי מהניסיון שלנו": מיושרת לימין (RTL), קלה ובלי תלות חיצונית. */
export function PersonalTip({ text, lang = "he" }: { text: string; lang?: string }) {
  const he = lang === "he";
  return (
    <aside
      data-testid="personal-tip"
      dir={he ? "rtl" : "ltr"}
      className="mt-10 rounded-2xl border border-terra-500/30 bg-terra-500/5 p-5 text-start border-s-4 border-s-terra-500"
    >
      <div className="mb-2 flex items-center gap-2 text-sm font-bold text-terra-600">
        <Lightbulb size={18} aria-hidden="true" />
        <span>{he ? "טיפ אישי מהניסיון שלנו" : "Personal Tip From Our Experience"}</span>
      </div>
      <p className="leading-relaxed text-forest-700">{text}</p>
    </aside>
  );
}

import type { ReactNode } from "react";
import { Search, X } from "lucide-react";
import { PetIcon } from "@/components/site/PetIcon";
import { useDebouncedField } from "@/hooks/useDebouncedCallback";

export interface ToolbarOption {
  id: string;
  label: string;
  count?: number;
  icon?: string;
}

export interface ChipGroup {
  key: string;
  label: string;
  options: ToolbarOption[];
  value?: string;
  /** מזהה האפשרות שנבחרה, או undefined לניקוי */
  onChange: (id: string | undefined) => void;
  allLabel?: string;
}

interface Props {
  search: string;
  onSearch: (value: string) => void;
  searchPlaceholder?: string;
  searchLabel?: string;
  /** פילים אופקיים ראשיים (קטגוריות / חיות) עם ספירה */
  categories?: ToolbarOption[];
  category?: string;
  onCategory?: (id: string | undefined) => void;
  categoriesLabel?: string;
  chipGroups?: ChipGroup[];
  sort?: { value: string; options: Array<{ id: string; label: string }>; onChange: (id: string) => void };
  hasActiveFilters: boolean;
  onReset: () => void;
  resultCount?: number;
  /** פקדים נוספים (למשל טווח מחירים) */
  children?: ReactNode;
}

const pill = (active: boolean) =>
  `inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500 focus-visible:ring-offset-1 cursor-pointer active:scale-[0.97] ${active ? "border-forest-700 bg-forest-700 text-white" : "border-cream-200 bg-white text-forest-600 hover:border-forest-400"}`;
const chip = (active: boolean) =>
  `rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500 focus-visible:ring-offset-1 cursor-pointer active:scale-[0.97] ${active ? "border-terra-500 bg-terra-500 text-white" : "border-cream-200 bg-white text-forest-500 hover:border-terra-400"}`;

/** סרגל סינון משותף: חיפוש (עם השהיה), פילים של קטגוריות, צ'יפים משניים, מיון ואיפוס. מתאים ל-RTL. */
export function CatalogToolbar(p: Props) {
  const [text, setText] = useDebouncedField(p.search, p.onSearch);
  return (
    <div className="glass-card space-y-3 rounded-2xl p-4" data-testid="catalog-toolbar">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative min-w-52 flex-1">
          <span className="sr-only">{p.searchLabel ?? "חיפוש"}</span>
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-forest-400" aria-hidden />
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={p.searchPlaceholder ?? "חיפוש..."} className="input-field !py-2 !ps-9" />
        </label>
        {p.children}
        {p.sort && (
          <label className="flex items-center gap-2 text-sm text-forest-700">
            מיון
            <select value={p.sort.value} onChange={(e) => p.sort!.onChange(e.target.value)} className="input-field !w-auto !py-2">
              {p.sort.options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </label>
        )}
        {p.hasActiveFilters && (
          <button type="button" onClick={p.onReset} className="inline-flex items-center gap-1 text-sm font-semibold text-forest-600 hover:text-forest-800">
            <X size={14} aria-hidden /> איפוס מסננים
          </button>
        )}
      </div>

      {p.categories && p.categories.length > 0 && (
        <div role="group" aria-label={p.categoriesLabel ?? "קטגוריות"} className="flex flex-wrap gap-2">
          {p.categories.map((c) => (
            <button key={c.id} type="button" aria-pressed={(p.category ?? "all") === c.id} onClick={() => p.onCategory?.(c.id === "all" ? undefined : c.id)} className={pill((p.category ?? "all") === c.id)}>
              {c.icon ? <PetIcon id={c.icon} size={14} /> : null}{c.label}{c.count !== undefined ? ` (${c.count})` : ""}
            </button>
          ))}
        </div>
      )}

      {p.chipGroups?.filter((g) => g.options.length > 0).map((g) => (
        <div key={g.key} role="group" aria-label={g.label} className="flex flex-wrap items-center gap-2 text-sm text-forest-700">
          <span>{g.label}:</span>
          <button type="button" aria-pressed={!g.value} onClick={() => g.onChange(undefined)} className={chip(!g.value)}>{g.allLabel ?? "הכל"}</button>
          {g.options.map((o) => (
            <button key={o.id} type="button" aria-pressed={g.value === o.id} onClick={() => g.onChange(g.value === o.id ? undefined : o.id)} className={chip(g.value === o.id)}>
              {o.label}{o.count !== undefined ? ` (${o.count})` : ""}
            </button>
          ))}
        </div>
      ))}

      {p.resultCount !== undefined && <p className="text-xs text-forest-400" aria-live="polite">{p.resultCount} תוצאות</p>}
    </div>
  );
}

export function EmptyCatalog({ text = "לא נמצאו תוצאות מתאימות", onReset }: { text?: string; onReset: () => void }) {
  return (
    <div data-testid="catalog-empty" className="glass-card rounded-2xl p-10 text-center">
      <p className="mb-4 text-forest-600">{text}</p>
      <button type="button" onClick={onReset} className="btn-outline text-sm">ניקוי מסננים</button>
    </div>
  );
}

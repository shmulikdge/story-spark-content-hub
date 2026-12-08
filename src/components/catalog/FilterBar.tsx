import { Search } from "lucide-react";
import { getColor } from "@/data/taxonomy";
import { FILTER_COLOR_IDS } from "@/lib/colors";
import type { ShopSearch, SortKey } from "@/lib/catalog";
import type { Product } from "@/types/product";

interface Props {
  products: Product[];
  search: ShopSearch;
  onChange: (patch: Partial<ShopSearch>) => void;
}

const toNumber = (value: string) => (value === "" ? undefined : Math.max(0, Number(value)));

/** מסננים שאין להם נתונים (צבע, מבצע, דירוג) לא מוצגים. */
export function FilterBar({ products, search, onChange }: Props) {
  // תמיד מוצגים 8 הצבעים הקבועים; צבע בלי מוצרים מעומעם ולא לחיץ
  const colors = FILTER_COLOR_IDS.flatMap((id) => {
    const color = getColor(id);
    return color ? [{ color, count: products.filter((p) => p.colors.includes(id)).length }] : [];
  });
  const hasSale = products.some((p) => p.price !== null && p.originalPrice !== null && p.originalPrice > p.price);
  const hasRating = products.some((p) => p.rating !== null);

  return (
    <div className="glass-card rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative flex-1 min-w-52">
          <span className="sr-only">חיפוש מוצר</span>
          <Search size={16} className="absolute top-1/2 -translate-y-1/2 start-3 text-forest-400" aria-hidden />
          <input
            type="search"
            value={search.q ?? ""}
            onChange={(e) => onChange({ q: e.target.value || undefined })}
            placeholder="חיפוש מוצר..."
            className="input-field !py-2 !ps-9"
          />
        </label>

        <fieldset className="flex items-center gap-2 text-sm text-forest-700">
          <legend className="sr-only">טווח מחירים בשקלים</legend>
          <span aria-hidden>מחיר ₪</span>
          <input
            type="number"
            min={0}
            inputMode="numeric"
            aria-label="מחיר מינימלי"
            placeholder="מ-"
            value={search.min ?? ""}
            onChange={(e) => onChange({ min: toNumber(e.target.value) })}
            className="input-field !w-24 !py-2"
          />
          <input
            type="number"
            min={0}
            inputMode="numeric"
            aria-label="מחיר מקסימלי"
            placeholder="עד"
            value={search.max ?? ""}
            onChange={(e) => onChange({ max: toNumber(e.target.value) })}
            className="input-field !w-24 !py-2"
          />
        </fieldset>

        <label className="flex items-center gap-2 text-sm text-forest-700">
          מיון
          <select
            value={search.sort ?? "newest"}
            onChange={(e) =>
              onChange({ sort: e.target.value === "newest" ? undefined : (e.target.value as SortKey) })
            }
            className="input-field !w-auto !py-2"
          >
            <option value="newest">חדשים</option>
            <option value="price-asc">מחיר: מהנמוך לגבוה</option>
            <option value="price-desc">מחיר: מהגבוה לנמוך</option>
            {hasRating && <option value="rating">דירוג</option>}
          </select>
        </label>

        {hasSale && (
          <label className="flex items-center gap-2 text-sm text-forest-700">
            <input
              type="checkbox"
              checked={!!search.sale}
              onChange={(e) => onChange({ sale: e.target.checked || undefined })}
            />
            במבצע בלבד
          </label>
        )}
      </div>

      {products.length > 0 && (
        <div role="group" aria-label="סינון לפי צבע" className="flex flex-wrap items-center gap-2 text-sm text-forest-700">
          <span>צבע:</span>
          <button
            aria-pressed={!search.color}
            onClick={() => onChange({ color: undefined })}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              !search.color ? "border-forest-600 bg-forest-600 text-cream-50" : "border-forest-200 bg-white hover:bg-cream-100"
            }`}
          >
            הכל
          </button>
          {colors.map(({ color: c, count }) => (
            <button
              key={c.id}
              disabled={count === 0 && search.color !== c.id}
              title={`${c.label} (${count})`}
              aria-label={`${c.label}, ${count} מוצרים`}
              aria-pressed={search.color === c.id}
              onClick={() => onChange({ color: search.color === c.id ? undefined : c.id })}
              style={{ backgroundColor: c.hex }}
              className={`w-7 h-7 rounded-full border border-forest-300 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed ${
                search.color === c.id ? "ring-2 ring-offset-2 ring-forest-600" : ""
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

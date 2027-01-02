import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { CatalogToolbar } from "@/components/catalog/CatalogToolbar";
import { getColor } from "@/data/taxonomy";
import { MATERIALS, SHAPES } from "@/lib/attributes";
import { NEEDS, SIZES, filterProducts, productFeatures, type ShopSearch, type SortKey } from "@/lib/catalog";
import { featureLabel } from "@/lib/facets";
import { FILTER_COLOR_IDS } from "@/lib/colors";
import { activeSources } from "@/lib/sources";
import type { Product } from "@/types/product";

interface Props {
  products: Product[];
  search: ShopSearch;
  onChange: (patch: Partial<ShopSearch>) => void;
  outOfStock?: ReadonlySet<string>;
}

const toNumber = (value: string) => (value === "" ? undefined : Math.max(0, Number(value)));

const pill = (on: boolean) => `cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500 ${on ? "border-forest-600 bg-forest-600 text-cream-50" : "border-forest-200 bg-white hover:bg-cream-100"}`;

/** מתחת לכמות הזו של מוצרים הפאנל המתקדם לא מוצג: אין מה לסנן. */
export const ADVANCED_MIN_PRODUCTS = 30;

/** כמה סינוני "מתקדם" פעילים כרגע (גודל, תכונה, צורך, חנות, צבע, צורה, חומר). */
export const advancedActiveCount = (s: ShopSearch) => [s.size, s.feature, s.need, s.source, s.color, s.shape, s.material].filter(Boolean).length;

export function FilterBar({ products, search, onChange, outOfStock }: Props) {
  // סגור כברירת מחדל בדסקטופ ובמובייל; נפתח רק בלחיצה. ה-URL נשאר מקור האמת לסינון עצמו.
  const [open, setOpen] = useState(false);
  const activeAdvanced = advancedActiveCount(search);
  // ספירות המאפיינים מתייחסות לחיה, לקטגוריה ולשאר הסינון, בלי להיעלם אחרי בחירת מאפיין.
  const scoped = filterProducts(products, { ...search, color: undefined, shape: undefined, material: undefined, sort: undefined, size: undefined, need: undefined, feature: undefined }, { ...(outOfStock ? { outOfStock } : {}) });
  // חנויות שיש בהן מוצרים בקטגוריה הנוכחית (בלי סינון החנות עצמו, כדי שהצ'יפים לא ייעלמו אחרי בחירה)
  const sources = activeSources(filterProducts(products, { ...search, source: undefined, color: undefined, shape: undefined, material: undefined, sort: undefined }));
  const colors = FILTER_COLOR_IDS.flatMap((id) => {
    const color = getColor(id);
    const count = scoped.filter((p) => p.colors.includes(id)).length;
    // צבעים בלי מוצרים מוסתרים (חוץ מהצבע שנבחר כרגע, כדי שאפשר יהיה לבטל אותו)
    return color && (count > 0 || search.color === id) ? [{ color, count }] : [];
  });
  const shapes = SHAPES.map((item) => ({ ...item, count: scoped.filter((p) => p.shapes.includes(item.id)).length })).filter((s) => s.count > 0 || search.shape === s.id);
  const materials = MATERIALS.map((item) => ({ ...item, count: scoped.filter((p) => p.materials.includes(item.id)).length })).filter((m) => m.count > 0 || search.material === m.id);
  const sizes = SIZES.map((item) => ({ ...item, count: scoped.filter((p) => p.petSize === item.id || p.petSize === "all").length })).filter((s) => s.count > 0 || search.size === s.id);
  const needs = NEEDS.map((item) => ({ ...item, count: scoped.filter((p) => (p.useCases ?? []).includes(item.id)).length })).filter((n) => n.count > 0 || search.need === n.id);
  // תכונות דינמיות: רק מה שקיים במוצרים המסוננים כרגע, עם ספירה (אין סינון שמוביל ל-0 תוצאות)
  const featureCounts = new Map<string, number>();
  for (const p of scoped) for (const f of productFeatures(p)) featureCounts.set(f, (featureCounts.get(f) ?? 0) + 1);
  const features = [...featureCounts.entries()].sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, count }));
  if (search.feature && !featureCounts.has(search.feature)) features.push({ id: search.feature, count: 0 });
  const hasSale = products.some((p) => p.price !== null && p.originalPrice !== null && p.originalPrice > p.price);
  const hasRating = products.some((p) => p.rating !== null);

  return (
    <div className="space-y-3">
      <CatalogToolbar
        search={search.q ?? ""}
        onSearch={(q) => onChange({ q: q.trim() || undefined })}
        searchPlaceholder="חיפוש מוצר..."
        searchLabel="חיפוש מוצר"
        sort={{
          value: search.sort ?? "newest",
          onChange: (id) => onChange({ sort: id === "newest" ? undefined : (id as SortKey) }),
          options: [
            { id: "newest", label: "חדשים" },
            { id: "price-asc", label: "מחיר: מהנמוך לגבוה" },
            { id: "price-desc", label: "מחיר: מהגבוה לנמוך" },
            ...(hasRating ? [{ id: "rating", label: "דירוג" }] : []),
          ],
        }}
        hasActiveFilters={!!(search.q || search.min !== undefined || search.max !== undefined || search.color || search.shape || search.material || search.sale || search.source || search.sort || search.size || search.need || search.feature || search.instock)}
        onReset={() => onChange({ q: undefined, min: undefined, max: undefined, color: undefined, shape: undefined, material: undefined, sale: undefined, source: undefined, sort: undefined, size: undefined, need: undefined, feature: undefined, instock: undefined })}
      >
        <fieldset className="flex items-center gap-2 text-sm text-forest-700">
          <legend className="sr-only">טווח מחירים בשקלים</legend>
          <span aria-hidden>מחיר ₪</span>
          <input type="number" min={0} inputMode="numeric" aria-label="מחיר מינימלי" placeholder="מ-" value={search.min ?? ""} onChange={(e) => onChange({ min: toNumber(e.target.value) })} className="input-field !w-24 !py-2" />
          <input type="number" min={0} inputMode="numeric" aria-label="מחיר מקסימלי" placeholder="עד" value={search.max ?? ""} onChange={(e) => onChange({ max: toNumber(e.target.value) })} className="input-field !w-24 !py-2" />
        </fieldset>
        <label className="flex items-center gap-2 text-sm text-forest-700">
          <input type="checkbox" checked={!!search.instock} onChange={(e) => onChange({ instock: e.target.checked || undefined })} />
          במלאי בלבד
        </label>
        {hasSale && (
          <label className="flex items-center gap-2 text-sm text-forest-700">
            <input type="checkbox" checked={!!search.sale} onChange={(e) => onChange({ sale: e.target.checked || undefined })} />
            במבצע בלבד
          </label>
        )}
      </CatalogToolbar>

      {products.length >= ADVANCED_MIN_PRODUCTS && (
      <details open={open} onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)} className="group glass-card rounded-2xl" data-testid="advanced-filters">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold text-forest-800 [&::-webkit-details-marker]:hidden">
        <span>סינון מתקדם{activeAdvanced > 0 && <span className="ms-2 rounded-full bg-forest-600 px-2 py-0.5 text-xs text-cream-50" aria-label={`${activeAdvanced} סינונים פעילים`}>{activeAdvanced}</span>}</span>
        <ChevronDown size={18} strokeWidth={1.5} aria-hidden className="transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className="px-4 pb-4 space-y-3">
      {sizes.some((s) => s.count > 0) && (
        <div role="group" aria-label="סינון לפי גודל חיה" className="flex flex-wrap items-center gap-2 text-sm text-forest-700">
          <span>גודל:</span>
          <button aria-pressed={!search.size} onClick={() => onChange({ size: undefined })} className={pill(!search.size)}>הכל</button>
          {sizes.map((s) => (
            <button key={s.id} aria-pressed={search.size === s.id} onClick={() => onChange({ size: search.size === s.id ? undefined : s.id })} className={`${pill(search.size === s.id)} disabled:opacity-40 disabled:cursor-not-allowed`}>{s.label} ({s.count})</button>
          ))}
        </div>
      )}
      {features.length > 0 && (
        <div role="group" aria-label="סינון לפי תכונה" className="flex flex-wrap items-center gap-2 text-sm text-forest-700">
          <span>תכונות:</span>
          <button aria-pressed={!search.feature} onClick={() => onChange({ feature: undefined })} className={pill(!search.feature)}>הכל</button>
          {features.map((f) => (
            <button key={f.id} aria-pressed={search.feature === f.id} onClick={() => onChange({ feature: search.feature === f.id ? undefined : f.id })} className={`${pill(search.feature === f.id)} disabled:opacity-40 disabled:cursor-not-allowed`}>{featureLabel(f.id)} ({f.count})</button>
          ))}
        </div>
      )}
      {needs.length > 0 && (
        <div role="group" aria-label="סינון לפי צורך או בעיה" className="flex flex-wrap items-center gap-2 text-sm text-forest-700">
          <span>צורך:</span>
          <button aria-pressed={!search.need} onClick={() => onChange({ need: undefined })} className={pill(!search.need)}>הכל</button>
          {needs.map((n) => (
            <button key={n.id} aria-pressed={search.need === n.id} onClick={() => onChange({ need: search.need === n.id ? undefined : n.id })} className={pill(search.need === n.id)}>{n.label} ({n.count})</button>
          ))}
        </div>
      )}
      {sources.length > 1 && (
        <div role="group" aria-label="סינון לפי חנות" className="flex flex-wrap items-center gap-2 text-sm text-forest-700">
          <span>חנות:</span>
          <button aria-pressed={!search.source} onClick={() => onChange({ source: undefined })} className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${!search.source ? "border-forest-600 bg-forest-600 text-cream-50" : "border-forest-200 bg-white hover:bg-cream-100"}`}>
            הכל
          </button>
          {sources.map((src) => (
            <button
              key={src.slug}
              aria-pressed={search.source === src.slug}
              onClick={() => onChange({ source: search.source === src.slug ? undefined : src.slug })}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${search.source === src.slug ? "border-forest-600 bg-forest-600 text-cream-50" : "border-forest-200 bg-white hover:bg-cream-100"}`}
            >
              {src.label} ({src.count})
            </button>
          ))}
        </div>
      )}

      {scoped.length > 0 && (
        <div role="group" aria-label="סינון לפי צבע" className="flex flex-wrap items-center gap-2 text-sm text-forest-700">
          <span>צבע:</span>
          <button aria-pressed={!search.color} onClick={() => onChange({ color: undefined })} className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${!search.color ? "border-forest-600 bg-forest-600 text-cream-50" : "border-forest-200 bg-white hover:bg-cream-100"}`}>
            הכל
          </button>
          {colors.map(({ color: c, count }) => (
            <button
              key={c.id}
              title={`${c.label} (${count})`}
              aria-label={`${c.label}, ${count} מוצרים`}
              aria-pressed={search.color === c.id}
              onClick={() => onChange({ color: search.color === c.id ? undefined : c.id })}
              style={{ backgroundColor: c.hex }}
              className={`w-7 h-7 rounded-full border border-forest-300 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed ${search.color === c.id ? "ring-2 ring-offset-2 ring-forest-600" : ""}`}
            />
          ))}
        </div>
      )}

      {(shapes.some((s) => s.count > 0) || materials.some((m) => m.count > 0)) && (
        <div className="flex flex-wrap items-center gap-3 text-sm text-forest-700">
          {shapes.some((s) => s.count > 0) && (
            <label className="flex items-center gap-2">
              צורה:
              <select aria-label="סינון לפי צורה" value={search.shape ?? ""} onChange={(e) => onChange({ shape: e.target.value || undefined })} className="input-field !w-auto !py-2">
                <option value="">כל הצורות</option>
                {shapes.map((s) => <option key={s.id} value={s.id}>{s.label} ({s.count})</option>)}
              </select>
            </label>
          )}
          {materials.some((m) => m.count > 0) && (
            <label className="flex items-center gap-2">
              חומר:
              <select aria-label="סינון לפי חומר" value={search.material ?? ""} onChange={(e) => onChange({ material: e.target.value || undefined })} className="input-field !w-auto !py-2">
                <option value="">כל החומרים</option>
                {materials.map((m) => <option key={m.id} value={m.id}>{m.label} ({m.count})</option>)}
              </select>
            </label>
          )}
          {(search.shape || search.material) && <button className="text-xs font-semibold text-forest-600 hover:text-forest-800" onClick={() => onChange({ shape: undefined, material: undefined })}>ניקוי צורה וחומר</button>}
        </div>
      )}
      </div>
      </details>
      )}
    </div>
  );
}

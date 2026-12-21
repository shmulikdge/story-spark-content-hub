import { PetIcon } from "@/components/site/PetIcon";
import { categoryTree, type ShopSearch } from "@/lib/catalog";

const chip = (active: boolean) =>
  `shrink-0 inline-flex items-center gap-1.5 cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terra-500 focus-visible:ring-offset-1 active:scale-[0.97] ${
    active ? "bg-forest-600 text-cream-50" : "bg-cream-100 text-forest-700 hover:bg-cream-200"
  }`;

interface Props {
  tree: ReturnType<typeof categoryTree>;
  search: ShopSearch;
  onChange: (patch: Partial<ShopSearch>) => void;
}

/** שתי שורות: קטגוריות, ומתחתן תתי-הקטגוריות של הקטגוריה שנבחרה. */
export function CategoryNav({ tree, search, onChange }: Props) {
  const selected = tree.find((c) => c.id === search.category);

  return (
    <div className="space-y-2">
      <nav aria-label="קטגוריות" className="flex gap-2 overflow-x-auto no-scrollbar md:flex-wrap">
        <button className={chip(!search.category)} onClick={() => onChange({ category: undefined, sub: undefined })}>
          כל הקטגוריות
        </button>
        {tree.map((c) => (
          <button
            key={c.id}
            aria-pressed={search.category === c.id}
            className={chip(search.category === c.id)}
            onClick={() => onChange({ category: c.id, sub: undefined })}
          >
            <PetIcon id={c.id} size={15} /> {c.label} <span className="opacity-60">({c.count})</span>
          </button>
        ))}
      </nav>

      {selected && selected.subcategories.length > 1 && (
        <nav
          aria-label="תתי-קטגוריות"
          className="flex gap-2 overflow-x-auto no-scrollbar md:flex-wrap border-s-4 border-terra-400 ps-3"
        >
          <button className={chip(!search.sub)} onClick={() => onChange({ sub: undefined })}>
            הכול
          </button>
          {selected.subcategories.map((s) => (
            <button
              key={s.id}
              aria-pressed={search.sub === s.id}
              className={chip(search.sub === s.id)}
              onClick={() => onChange({ sub: s.id })}
            >
              {s.label} <span className="opacity-60">({s.count})</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}

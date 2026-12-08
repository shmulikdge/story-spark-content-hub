import { useState } from "react";
import { Loader2 } from "lucide-react";
import { CategoryNav } from "@/components/catalog/CategoryNav";
import { FilterBar } from "@/components/catalog/FilterBar";
import { PetTabs } from "@/components/catalog/PetTabs";
import { ProductGrid } from "@/components/site/ProductCard";
import { getCategory, getPet, getSubcategory } from "@/data/taxonomy";
import { useProducts } from "@/hooks/useProducts";
import { categoryTree, filterProducts, forPet, type ShopSearch } from "@/lib/catalog";

const PAGE = 24;

interface Props {
  search: ShopSearch;
  onSearchChange: (next: ShopSearch) => void;
}

export function ShopPage({ search, onSearchChange }: Props) {
  const { products, isLoading, isError, refetch } = useProducts();
  const [visible, setVisible] = useState(PAGE);

  const onChange = (patch: Partial<ShopSearch>) => {
    setVisible(PAGE);
    onSearchChange({ ...search, ...patch });
  };

  const results = filterProducts(products, search);
  const pet = getPet(search.pet);
  const category = getCategory(search.category);
  const sub = getSubcategory(search.category, search.sub);
  const title = [sub?.label ?? category?.label ?? "כל המוצרים", pet && `ל${pet.label}`]
    .filter(Boolean)
    .join(" ");
  const filtered = !!(search.q || search.min !== undefined || search.max !== undefined || search.color || search.sale);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 lg:pt-28 pb-10 space-y-4">
      <PetTabs products={products} active={search.pet} />
      <CategoryNav tree={categoryTree(products, search.pet)} search={search} onChange={onChange} />
      <FilterBar products={forPet(products, search.pet)} search={search} onChange={onChange} />

      <div className="flex flex-wrap items-baseline justify-between gap-2 pt-2">
        <h1 className="font-display text-2xl font-bold text-forest-800">{title}</h1>
        {!isLoading && !isError && <p className="text-sm text-forest-500">{results.length} מוצרים</p>}
      </div>

      {isLoading ? (
        <div className="py-20 flex justify-center text-forest-500" role="status" aria-label="טוען">
          <Loader2 className="animate-spin" />
        </div>
      ) : isError ? (
        <div className="py-16 text-center space-y-4">
          <p className="text-forest-700">לא הצלחנו לטעון את המוצרים.</p>
          <button onClick={() => void refetch()} className="btn-primary text-sm">ניסיון נוסף</button>
        </div>
      ) : results.length === 0 ? (
        <div className="py-16 text-center space-y-4">
          <p className="text-forest-700">
            {pet && forPet(products, pet.id).length === 0
              ? `מוצרים ל${pet.label} יתווספו בקרוב.`
              : "לא נמצאו מוצרים שמתאימים לסינון."}
          </p>
          {(filtered || category) && (
            <button onClick={() => onChange({ category: undefined, sub: undefined, q: undefined, min: undefined, max: undefined, color: undefined, sale: undefined })} className="btn-outline text-sm">
              ניקוי הסינון
            </button>
          )}
        </div>
      ) : (
        <>
          <ProductGrid products={results.slice(0, visible)} activeColor={search.color} />
          {results.length > visible && (
            <div className="text-center pt-4">
              <button onClick={() => setVisible((v) => v + PAGE)} className="btn-primary">
                הצגת מוצרים נוספים
              </button>
            </div>
          )}
          <p className="text-xs text-forest-400 text-center pt-4">
            המחירים להמחשה ועשויים להשתנות. המחיר הקובע הוא זה שמופיע ב-AliExpress.
          </p>
        </>
      )}
    </div>
  );
}

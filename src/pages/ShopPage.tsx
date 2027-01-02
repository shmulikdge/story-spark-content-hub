import { AffiliateDisclosure } from "@/components/site/AffiliateDisclosure";
import { ShopCrossLinks } from "@/components/site/ShopCrossLinks";
import { CategoryGuide } from "@/components/site/CategoryGuide";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { CategoryNav } from "@/components/catalog/CategoryNav";
import { FilterBar } from "@/components/catalog/FilterBar";
import { PetTabs } from "@/components/catalog/PetTabs";
import { ProductGrid } from "@/components/site/ProductCard";
import { getCategory, getPet, getSubcategory } from "@/data/taxonomy";
import type { Product } from "@/types/product";
import { useProducts } from "@/hooks/useProducts";
import { useOutOfStockIds } from "@/hooks/useOutOfStock";
import { useAliExpressSearch } from "@/hooks/useAliExpress";
import { categoryTree, filterProducts, forPet, type ShopSearch } from "@/lib/catalog";

const PAGE = 24;

interface Props {
  search: ShopSearch;
  onSearchChange: (next: ShopSearch) => void;
  initialProducts?: Product[];
}

export function ShopPage({ search, onSearchChange, initialProducts }: Props) {
  const { products, isLoading, isError, refetch } = useProducts({ initialData: initialProducts });
  const [visible, setVisible] = useState(PAGE);
  const [liveRequest, setLiveRequest] = useState<{ keywords: string; page: number } | null>(null);
  const live = useAliExpressSearch(liveRequest);

  const onChange = (patch: Partial<ShopSearch>) => {
    setVisible(PAGE);
    setLiveRequest(null);
    onSearchChange({ ...search, ...patch });
  };

  const outOfStock = useOutOfStockIds(!!search.instock);
  const results = filterProducts(products, search, { outOfStock });
  const pet = getPet(search.pet);
  const category = getCategory(search.category);
  const sub = getSubcategory(search.category, search.sub);
  const title = [sub?.label ?? category?.label ?? "כל המוצרים", pet && `ל${pet.label}`]
    .filter(Boolean)
    .join(" ");
  const filtered = !!(search.q || search.min !== undefined || search.max !== undefined || search.color || search.shape || search.material || search.sale || search.size || search.need || search.feature || search.instock);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 lg:pt-28 pb-10 space-y-4">
      <PetTabs products={products} active={search.pet} />
      <CategoryNav tree={categoryTree(products, search.pet)} search={search} onChange={onChange} />
      <FilterBar products={products} search={search} onChange={onChange} outOfStock={outOfStock} />

      <div className="flex flex-wrap items-center gap-3">
        <button
          className="btn-outline text-sm disabled:opacity-60"
          disabled={!search.q?.trim() || search.q.trim().length < 2 || live.isFetching}
          onClick={() => setLiveRequest({ keywords: [search.q?.trim(), search.pet && ({ dogs: "dog", cats: "cat", rodents: "hamster", fish: "aquarium", birds: "bird" }[search.pet]), search.category].filter(Boolean).join(" ").slice(0, 120), page: 1 })}
        >
          {live.isFetching && <Loader2 size={16} className="animate-spin" aria-hidden />}
          חיפוש ב-AliExpress
        </button>
        <p className="text-xs text-forest-500">הזינו מילת חיפוש כדי לחפש גם בתוכנית השותפים. מומלץ לחפש באנגלית.</p>
      </div>

      {liveRequest && (
        <section aria-label="תוצאות AliExpress" className="space-y-4">
          <h2 className="font-display text-xl font-bold text-forest-800">תוצאות מתוכנית השותפים של AliExpress</h2>
          <p className="text-xs text-forest-500">תוצאות חיות לפי מילות החיפוש, בנפרד מהקטלוג. מסנני מחיר, צבע, צורה, חומר ומבצע חלים על הקטלוג בלבד.</p>
          {live.isFetching ? <p role="status" className="text-sm text-forest-500">מחפש ב-AliExpress...</p> : live.isError ? (
            <div className="space-y-3">
              <p role="alert" className="text-sm text-error-600">{live.error.message}</p>
              <button className="btn-outline text-sm" onClick={() => void live.refetch()}>ניסיון נוסף ב-AliExpress</button>
            </div>
          ) : live.data && (
            <>
              {live.data.products.length ? <ProductGrid products={live.data.products} /> : <p className="text-sm text-forest-500">לא נמצאו מוצרים עם קישור שותפים בחיפוש זה.</p>}
              <div className="flex gap-3 items-center">
                {liveRequest.page > 1 && <button className="btn-outline text-sm" onClick={() => setLiveRequest({ ...liveRequest, page: liveRequest.page - 1 })}>העמוד הקודם ב-AliExpress</button>}
                {live.data.hasMore && <button className="btn-outline text-sm" onClick={() => setLiveRequest({ ...liveRequest, page: liveRequest.page + 1 })}>העמוד הבא ב-AliExpress</button>}
              </div>
              <p className="text-xs text-forest-400">המחירים בשקלים ועשויים להשתנות. קישורי הרכישה הם קישורי שותפים.</p>
            </>
          )}
        </section>
      )}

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
              : pet && category
                ? `אין כרגע ${sub?.label ?? category.label} ל${pet.label}.`
                : "לא נמצאו מוצרים שמתאימים לסינון."}
          </p>
          {pet && category && (
            <button onClick={() => onChange({ pet: undefined })} className="btn-outline text-sm">
              הצגת {sub?.label ?? category.label} לכל החיות
            </button>
          )}
          {(filtered || category) && (
            <button onClick={() => onChange({ category: undefined, sub: undefined, q: undefined, min: undefined, max: undefined, color: undefined, shape: undefined, material: undefined, sale: undefined, size: undefined, need: undefined, feature: undefined, instock: undefined })} className="btn-outline text-sm">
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
      <AffiliateDisclosure className="text-center" />
      <ShopCrossLinks pet={search.pet} category={search.category} sub={search.sub} />
      {!filtered && <CategoryGuide pet={search.pet} category={search.category} sub={search.sub} />}
    </div>
  );
}

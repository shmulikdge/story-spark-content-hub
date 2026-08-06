import { useState, useMemo } from 'react';
import { SlidersHorizontal, X, Star, ChevronDown } from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { categories } from '@/data/categories';
import { ProductCard } from '@/components/site/ProductCard';
import type { Product, CategoryId } from '@/types';

interface ShopPageProps {
  category: CategoryId;
  onViewProduct: (product: Product) => void;
  products: Product[];
}

export function ShopPage({ category, onViewProduct, products }: ShopPageProps) {
  const { t, lang } = useLang();
  const [selectedSubs, setSelectedSubs] = useState<string[]>([]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 200]);
  const [minRating, setMinRating] = useState(0);
  const [sortBy, setSortBy] = useState<'newest' | 'priceLow' | 'priceHigh' | 'rating'>('newest');
  const [showFilters, setShowFilters] = useState(false);

  const catInfo = categories.find((c) => c.id === category)!;
  const catProducts = useMemo(() => products.filter((p) => p.category === category), [products, category]);

  const availableColors = useMemo(() => {
    const set = new Set<string>();
    catProducts.forEach((p) => (p.colors || []).forEach((c) => set.add(c)));
    return [...set].sort();
  }, [catProducts]);

  const availableSizes = useMemo(() => {
    const set = new Set<string>();
    catProducts.forEach((p) => (p.variants || []).forEach((v) => set.add(v)));
    return [...set].sort();
  }, [catProducts]);

  const filtered = useMemo(() => {
    let result = catProducts.filter((p) => {
      if (selectedSubs.length > 0 && !selectedSubs.includes(p.subcategory)) return false;
      if (selectedColors.length > 0 && !(p.colors || []).some((c) => selectedColors.includes(c))) return false;
      if (selectedSizes.length > 0 && !(p.variants || []).some((v) => selectedSizes.includes(v))) return false;
      if (p.price < priceRange[0] || p.price > priceRange[1]) return false;
      if (p.rating < minRating) return false;
      return true;
    });

    switch (sortBy) {
      case 'priceLow': result = [...result].sort((a, b) => a.price - b.price); break;
      case 'priceHigh': result = [...result].sort((a, b) => b.price - a.price); break;
      case 'rating': result = [...result].sort((a, b) => b.rating - a.rating); break;
      default: result = [...result].sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
    }
    return result;
  }, [catProducts, selectedSubs, selectedColors, selectedSizes, priceRange, minRating, sortBy]);

  const toggleSub = (subId: string) => {
    setSelectedSubs((prev) => prev.includes(subId) ? prev.filter((s) => s !== subId) : [...prev, subId]);
  };

  const toggleColor = (color: string) => {
    setSelectedColors((prev) => prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]);
  };

  const toggleSize = (size: string) => {
    setSelectedSizes((prev) => prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]);
  };

  const clearFilters = () => {
    setSelectedSubs([]);
    setSelectedColors([]);
    setSelectedSizes([]);
    setPriceRange([0, 200]);
    setMinRating(0);
    setSortBy('newest');
  };

  const subCats = catInfo.subcategories;
  const catLabel = t.catLabel(category);

  const FilterPanel = () => (
    <div className="space-y-6">
      {/* Subcategories */}
      <div>
        <h4 className="font-display text-sm font-semibold text-forest-700 mb-3 uppercase tracking-wide">{t.product.tags}</h4>
        <div className="flex flex-wrap gap-2">
          {subCats.map((sub) => {
            const subLabel = t.subLabel(category, sub.labelKey);
            const active = selectedSubs.includes(sub.id);
            return (
              <button
                key={sub.id}
                onClick={() => toggleSub(sub.id)}
                className={`tag-pill transition-all ${
                  active ? 'bg-forest-600 text-cream-50' : 'bg-cream-100 text-forest-600 hover:bg-cream-200'
                }`}
              >
                {subLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Colors */}
      {availableColors.length > 0 && (
        <div>
          <h4 className="font-display text-sm font-semibold text-forest-700 mb-3 uppercase tracking-wide">{t.admin.csvColorFilter}</h4>
          <div className="flex flex-wrap gap-2">
            {availableColors.map((color) => {
              const active = selectedColors.includes(color);
              return (
                <button
                  key={color}
                  onClick={() => toggleColor(color)}
                  className={`tag-pill transition-all ${
                    active ? 'bg-forest-600 text-cream-50' : 'bg-cream-100 text-forest-600 hover:bg-cream-200'
                  }`}
                >
                  {color}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Sizes */}
      {availableSizes.length > 0 && (
        <div>
          <h4 className="font-display text-sm font-semibold text-forest-700 mb-3 uppercase tracking-wide">{t.admin.csvSizeFilter}</h4>
          <div className="flex flex-wrap gap-2">
            {availableSizes.map((size) => {
              const active = selectedSizes.includes(size);
              return (
                <button
                  key={size}
                  onClick={() => toggleSize(size)}
                  className={`tag-pill transition-all ${
                    active ? 'bg-forest-600 text-cream-50' : 'bg-cream-100 text-forest-600 hover:bg-cream-200'
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Price */}
      <div>
        <h4 className="font-display text-sm font-semibold text-forest-700 mb-3 uppercase tracking-wide">{t.product.priceRange}</h4>
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={priceRange[0]}
            onChange={(e) => setPriceRange([Number(e.target.value), priceRange[1]])}
            className="input-field text-sm py-2"
            min={0}
          />
          <span className="text-forest-400">—</span>
          <input
            type="number"
            value={priceRange[1]}
            onChange={(e) => setPriceRange([priceRange[0], Number(e.target.value)])}
            className="input-field text-sm py-2"
            min={0}
          />
        </div>
      </div>

      {/* Rating */}
      <div>
        <h4 className="font-display text-sm font-semibold text-forest-700 mb-3 uppercase tracking-wide">{t.product.rating}</h4>
        <div className="space-y-2">
          {[0, 4, 4.5, 4.8].map((r) => (
            <button
              key={r}
              onClick={() => setMinRating(r)}
              className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                minRating === r ? 'bg-forest-50 text-forest-700 font-semibold' : 'text-forest-500 hover:bg-cream-100'
              }`}
            >
              {r === 0 ? (
                <span>{t.misc.allRatings}</span>
              ) : (
                <>
                  <Star size={14} className="text-terra-500" fill="currentColor" />
                  <span>{r}+ {t.product.rating}</span>
                </>
              )}
            </button>
          ))}
        </div>
      </div>

      <button onClick={clearFilters} className="btn-outline w-full text-sm py-2">
        {t.product.clearFilters}
      </button>
    </div>
  );

  return (
    <div className="pt-20 lg:pt-24 animate-fade-in">
      {/* Category banner */}
      <div className="relative h-48 md:h-64 overflow-hidden">
        <img src={catInfo.image} alt={catInfo.emoji} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950/80 to-forest-900/30" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <span className="text-5xl md:text-6xl block mb-2">{catInfo.emoji}</span>
            <h1 className="font-display text-3xl md:text-4xl font-700 text-cream-50">{catLabel}</h1>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Mobile filter toggle */}
        <div className="lg:hidden mb-4 flex items-center justify-between">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="btn-outline text-sm py-2"
          >
            <SlidersHorizontal size={16} /> {t.product.filters}
          </button>
          <SortDropdown sortBy={sortBy} setSortBy={setSortBy} t={t} />
        </div>

        <div className="flex gap-8">
          {/* Sidebar */}
          <aside className={`lg:w-64 flex-shrink-0 ${showFilters ? 'fixed inset-0 z-50 bg-cream-50 p-6 overflow-y-auto' : 'hidden lg:block'}`}>
            {showFilters && (
              <div className="flex items-center justify-between mb-4 lg:hidden">
                <h3 className="font-display text-lg font-semibold">{t.product.filters}</h3>
                <button onClick={() => setShowFilters(false)} className="p-2 rounded-full hover:bg-cream-200">
                  <X size={20} />
                </button>
              </div>
            )}
            <div className="lg:sticky lg:top-24">
              <h3 className="font-display text-lg font-semibold text-forest-800 mb-4 hidden lg:block">{t.product.filters}</h3>
              <FilterPanel />
            </div>
          </aside>

          {/* Products grid */}
          <div className="flex-1">
            <div className="hidden lg:flex items-center justify-between mb-6">
              <p className="text-sm text-forest-500">
                <span className="font-bold text-forest-700">{filtered.length}</span> {t.product.results}
              </p>
              <SortDropdown sortBy={sortBy} setSortBy={setSortBy} t={t} />
            </div>

            {filtered.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-forest-400 text-lg">{t.product.noResults}</p>
                <button onClick={clearFilters} className="btn-primary mt-4 text-sm">
                  {t.product.clearFilters}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {filtered.map((product, i) => (
                  <div key={product.id} className="animate-fade-in-up" style={{ animationDelay: `${i * 0.05}s` }}>
                    <ProductCard product={product} onView={onViewProduct} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SortDropdown({ sortBy, setSortBy, t }: {
  sortBy: string;
  setSortBy: (v: 'newest' | 'priceLow' | 'priceHigh' | 'rating') => void;
  t: any;
}) {
  const [open, setOpen] = useState(false);
  const options = [
    { value: 'newest', label: t.product.sortNewest },
    { value: 'priceLow', label: t.product.sortPriceLow },
    { value: 'priceHigh', label: t.product.sortPriceHigh },
    { value: 'rating', label: t.product.sortRating },
  ];
  const current = options.find((o) => o.value === sortBy);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/70 border border-cream-300 text-sm font-semibold text-forest-700 hover:bg-cream-100 transition-colors"
      >
        {t.product.sortBy}: {current?.label}
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute top-full mt-2 end-0 z-20 w-56 rounded-xl bg-cream-50 shadow-xl border border-cream-200 overflow-hidden animate-scale-in">
            {options.map((opt) => (
              <button
                key={opt.value}
                onClick={() => { setSortBy(opt.value as any); setOpen(false); }}
                className={`w-full text-start px-4 py-2.5 text-sm transition-colors ${
                  sortBy === opt.value ? 'bg-forest-50 text-forest-700 font-semibold' : 'text-forest-600 hover:bg-cream-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

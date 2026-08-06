import { useState, useEffect, useMemo } from 'react';
import {
  Shield, Lock, Package, MousePointerClick, DollarSign,
  Link2, Plus, Edit2, Trash2, Save, TrendingUp, Loader2,
  Search, Filter, CheckSquare, Square, X, ArrowUpDown, Copy, Layers, SkipForward,
} from 'lucide-react';
import { useLang } from '@/i18n/LanguageContext';
import { Modal } from '@/components/site/Modal';
import { Badge } from '@/components/site/Badge';
import { IngestionHub } from '@/components/admin/IngestionHub';
import { AffiliateConfigTab } from '@/components/admin/AffiliateConfigTab';
import { loadAffiliateConfig, type AffiliateConfig } from '@/lib/affiliate';
import { useProducts } from '@/hooks/useProducts';
import type { Product } from '@/types';

const ADMIN_PIN = '1234';

type AdminView = 'dashboard' | 'ingestion' | 'affiliate';
type SortField = 'name' | 'price' | 'date';
type SortDir = 'asc' | 'desc';

// ─── Duplicate detection ──────────────────────────────────────────────────

interface DuplicateMatch {
  existing: Product;
  reason: 'name' | 'image' | 'url';
}

function findDuplicate(product: Product, allProducts: Product[]): DuplicateMatch | null {
  const normalize = (s: string) => s.toLowerCase().trim();
  const normName = normalize(product.name);
  const normImage = product.image?.trim();
  const normUrl = product.affiliateUrl?.trim();

  for (const existing of allProducts) {
    // Match by ID
    if (existing.id === product.id) return { existing, reason: 'url' };
    // Match by name (exact or one contains the other)
    if (normName && normalize(existing.name) === normName) {
      return { existing, reason: 'name' };
    }
    // Match by image URL
    if (normImage && existing.image?.trim() === normImage) {
      return { existing, reason: 'image' };
    }
    // Match by affiliate URL (strip query params for comparison)
    if (normUrl && existing.affiliateUrl) {
      const stripQuery = (u: string) => { try { const url = new URL(u); url.search = ''; return url.toString(); } catch { return u; } };
      if (stripQuery(existing.affiliateUrl) === stripQuery(normUrl)) {
        return { existing, reason: 'url' };
      }
    }
  }
  return null;
}

export function AdminPage() {
  const { t, lang } = useLang();
  const [authed, setAuthed] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);
  const { products: productList, loading, insertProduct, updateProduct: updateDbProduct, deleteProduct: deleteDbProduct, deleteProducts: deleteDbProducts, refetch } = useProducts();
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
  const [view, setView] = useState<AdminView>('dashboard');
  const [affiliateConfig, setAffiliateConfig] = useState<AffiliateConfig>(() => loadAffiliateConfig());
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState(false);

  // Duplicate resolution state
  const [pendingImport, setPendingImport] = useState<Product | null>(null);
  const [duplicateInfo, setDuplicateInfo] = useState<DuplicateMatch | null>(null);

  useEffect(() => {
    setAffiliateConfig(loadAffiliateConfig());
  }, []);

  const handleLogin = () => {
    if (pin === ADMIN_PIN) {
      setAuthed(true);
      setError(false);
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
    }
  };

  const handleImport = async (product: Product) => {
    const dup = findDuplicate(product, productList);
    if (dup) {
      setPendingImport(product);
      setDuplicateInfo(dup);
    } else {
      await insertProduct(product);
    }
  };

  const resolveDuplicate = async (action: 'skip' | 'merge' | 'duplicate') => {
    if (!pendingImport || !duplicateInfo) return;
    if (action === 'skip') {
      // Do nothing
    } else if (action === 'merge') {
      // Update existing product with new data
      await updateDbProduct({ ...pendingImport, id: duplicateInfo.existing.id });
    } else {
      // Import as new duplicate with a fresh ID
      await insertProduct({ ...pendingImport, id: `dup-${Date.now()}` });
    }
    setPendingImport(null);
    setDuplicateInfo(null);
  };

  const totalClicks = productList.reduce((sum, p) => sum + p.clicks, 0);
  const totalRevenue = productList.reduce((sum, p) => sum + p.clicks * p.price * 0.05, 0);

  const filteredProducts = useMemo(() => {
    let result = productList.filter((p) => {
      const matchesSearch = !searchQuery ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.nameHe.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });

    // Sort
    result = [...result].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortField === 'price') cmp = a.price - b.price;
      else if (sortField === 'date') {
        // DB products (have source) come first as "newest", then seed by id
        const aIsDb = !!((a as { source?: string }).source);
        const bIsDb = !!((b as { source?: string }).source);
        cmp = aIsDb === bIsDb ? 0 : aIsDb ? -1 : 1;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return result;
  }, [productList, searchQuery, categoryFilter, sortField, sortDir]);

  const allFilteredSelected = filteredProducts.length > 0 &&
    filteredProducts.every((p) => selectedIds.has(p.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const p of filteredProducts) next.delete(p.id);
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const p of filteredProducts) next.add(p.id);
        return next;
      });
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkDelete = async () => {
    setDeleting(true);
    await deleteDbProducts([...selectedIds]);
    setDeleting(false);
    setSelectedIds(new Set());
    setBulkDeleteConfirm(false);
  };

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir(field === 'name' ? 'asc' : 'desc');
    }
  };

  const stats = [
    { icon: Package, label: t.admin.totalProducts, value: productList.length, color: 'forest' },
    { icon: MousePointerClick, label: t.admin.totalClicks, value: totalClicks.toLocaleString(), color: 'terra' },
    { icon: DollarSign, label: t.admin.totalRevenue, value: `$${totalRevenue.toFixed(0)}`, color: 'success' },
    { icon: Link2, label: t.admin.affiliateLinks, value: productList.length, color: 'warning' },
  ];

  // Login screen
  if (!authed) {
    return (
      <div className="pt-20 lg:pt-24 min-h-screen flex items-center justify-center animate-fade-in">
        <div className="max-w-md w-full mx-4">
          <div className="glass-card rounded-3xl p-8 text-center">
            <div className="w-16 h-16 rounded-2xl bg-forest-100 flex items-center justify-center mx-auto mb-4">
              <Shield className="text-forest-600" size={32} />
            </div>
            <h1 className="font-display text-2xl font-bold text-forest-800">{t.admin.login}</h1>
            <p className="text-forest-500 mt-2 text-sm">{t.admin.enterPin}</p>

            <div className="mt-6 relative max-w-xs mx-auto">
              <Lock className="absolute top-1/2 -translate-y-1/2 start-4 text-forest-400" size={18} />
              <input
                type="password"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                placeholder="••••"
                maxLength={4}
                className={`input-field text-center text-2xl tracking-[1rem] ps-12 ${error ? 'border-error-500 animate-pulse-soft' : ''}`}
              />
            </div>

            {error && <p className="text-error-500 text-sm mt-3">{t.admin.wrongPin}</p>}

            <button onClick={handleLogin} className="btn-primary w-full mt-4">
              <Shield size={16} /> {t.admin.login}
            </button>

            <p className="text-xs text-forest-400 mt-4">
              {lang === 'he' ? 'PIN לדמו: 1234' : 'Demo PIN: 1234'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Dashboard
  return (
    <div className="pt-20 lg:pt-24 animate-fade-in">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl font-bold text-forest-800">{t.admin.dashboard}</h1>
            <p className="text-sm text-forest-500">{t.admin.title}</p>
          </div>
          <button onClick={() => setAuthed(false)} className="btn-outline text-sm">
            {t.admin.logout}
          </button>
        </div>

        {/* View toggle */}
        <div className="flex flex-wrap gap-2 mb-6 p-1 rounded-full bg-cream-100 w-fit">
          <button
            onClick={() => setView('dashboard')}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
              view === 'dashboard' ? 'bg-forest-600 text-cream-50 shadow-md' : 'text-forest-600 hover:bg-forest-50'
            }`}
          >
            {t.admin.inventory}
          </button>
          <button
            onClick={() => setView('ingestion')}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
              view === 'ingestion' ? 'bg-forest-600 text-cream-50 shadow-md' : 'text-forest-600 hover:bg-forest-50'
            }`}
          >
            {t.admin.ingestionHub}
          </button>
          <button
            onClick={() => setView('affiliate')}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all ${
              view === 'affiliate' ? 'bg-forest-600 text-cream-50 shadow-md' : 'text-forest-600 hover:bg-forest-50'
            }`}
          >
            {t.admin.affiliateView}
          </button>
        </div>

        {view === 'dashboard' && (
          <>
            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {stats.map((stat, i) => {
                const Icon = stat.icon;
                const colorClasses: Record<string, string> = {
                  forest: 'bg-forest-100 text-forest-700',
                  terra: 'bg-terra-100 text-terra-700',
                  success: 'bg-success-100 text-success-700',
                  warning: 'bg-warning-100 text-warning-700',
                };
                return (
                  <div key={i} className="glass-card rounded-2xl p-5 animate-fade-in-up" style={{ animationDelay: `${i * 0.05}s` }}>
                    <div className={`w-10 h-10 rounded-xl ${colorClasses[stat.color]} flex items-center justify-center mb-3`}>
                      <Icon size={20} />
                    </div>
                    <p className="font-display text-2xl font-bold text-forest-800">{stat.value}</p>
                    <p className="text-xs text-forest-500">{stat.label}</p>
                  </div>
                );
              })}
            </div>

            {/* Inventory table */}
            <div className="glass-card rounded-2xl overflow-hidden">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 border-b border-cream-200">
                <h2 className="font-display text-lg font-semibold text-forest-800">{t.admin.inventory}</h2>
                <button
                  onClick={() => { setEditingProduct(null); setIsAdding(true); }}
                  className="btn-primary text-sm py-2"
                >
                  <Plus size={16} /> {t.admin.addProduct}
                </button>
              </div>

              {/* Search + Filter + Sort bar */}
              <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-cream-100 bg-cream-50/50">
                <div className="relative flex-1">
                  <Search className="absolute top-1/2 -translate-y-1/2 start-3 text-forest-400" size={18} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.admin.searchProducts}
                    className="input-field ps-10"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute top-1/2 -translate-y-1/2 end-3 text-forest-400 hover:text-forest-600"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
                <div className="relative sm:w-48">
                  <Filter className="absolute top-1/2 -translate-y-1/2 start-3 text-forest-400 pointer-events-none" size={18} />
                  <select
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="input-field ps-10 appearance-none cursor-pointer"
                  >
                    <option value="all">{t.admin.allCategoriesFilter}</option>
                    <option value="dogs">{lang === 'he' ? 'כלבים' : 'Dogs'}</option>
                    <option value="cats">{lang === 'he' ? 'חתולים' : 'Cats'}</option>
                    <option value="rodents">{lang === 'he' ? 'מכרסמים' : 'Rodents'}</option>
                    <option value="fish">{lang === 'he' ? 'דגים' : 'Fish'}</option>
                    <option value="birds">{lang === 'he' ? 'עופות' : 'Birds'}</option>
                  </select>
                </div>
                <div className="relative sm:w-40">
                  <ArrowUpDown className="absolute top-1/2 -translate-y-1/2 start-3 text-forest-400 pointer-events-none" size={18} />
                  <select
                    value={`${sortField}-${sortDir}`}
                    onChange={(e) => {
                      const [field, dir] = e.target.value.split('-') as [SortField, SortDir];
                      setSortField(field);
                      setSortDir(dir);
                    }}
                    className="input-field ps-10 appearance-none cursor-pointer"
                  >
                    <option value="date-desc">{lang === 'he' ? 'חדש ביותר' : 'Newest first'}</option>
                    <option value="date-asc">{lang === 'he' ? 'ישן ביותר' : 'Oldest first'}</option>
                    <option value="name-asc">{lang === 'he' ? 'שם (א-ת)' : 'Name (A-Z)'}</option>
                    <option value="name-desc">{lang === 'he' ? 'שם (ת-א)' : 'Name (Z-A)'}</option>
                    <option value="price-asc">{lang === 'he' ? 'מחיר: נמוך לגבוה' : 'Price: Low to High'}</option>
                    <option value="price-desc">{lang === 'he' ? 'מחיר: גבוה לנמוך' : 'Price: High to Low'}</option>
                  </select>
                </div>
              </div>

              {/* Bulk action bar */}
              {selectedIds.size > 0 && (
                <div className="flex items-center justify-between gap-3 px-4 py-2.5 bg-forest-50 border-b border-forest-100 animate-fade-in">
                  <span className="text-sm font-semibold text-forest-700">
                    {selectedIds.size} {t.admin.selected}
                  </span>
                  <button
                    onClick={() => setBulkDeleteConfirm(true)}
                    disabled={deleting}
                    className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-error-600 text-white text-sm font-semibold hover:bg-error-700 transition-colors disabled:opacity-50"
                  >
                    {deleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    {t.admin.deleteSelected}
                  </button>
                </div>
              )}

              {loading && (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="text-forest-400 animate-spin" size={24} />
                </div>
              )}
              {!loading && filteredProducts.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-forest-400">
                  <Package size={40} className="mb-3 opacity-50" />
                  <p className="text-sm font-medium">{t.admin.noProductsFound}</p>
                </div>
              )}
              {!loading && filteredProducts.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-cream-100 text-xs font-semibold text-forest-600 uppercase tracking-wide">
                        <th className="px-4 py-3 text-start w-10">
                          <button
                            onClick={toggleSelectAll}
                            className="text-forest-600 hover:text-forest-800 transition-colors"
                            title={t.admin.selectAll}
                          >
                            {allFilteredSelected ? <CheckSquare size={18} /> : <Square size={18} />}
                          </button>
                        </th>
                        <th className="px-4 py-3 text-start">
                          <button onClick={() => toggleSort('name')} className="flex items-center gap-1 hover:text-forest-800">
                            {t.admin.productName}
                            <ArrowUpDown size={12} className={sortField === 'name' ? 'text-terra-500' : 'opacity-40'} />
                          </button>
                        </th>
                        <th className="px-4 py-3 text-start">{t.admin.category}</th>
                        <th className="px-4 py-3 text-start">
                          <button onClick={() => toggleSort('price')} className="flex items-center gap-1 hover:text-forest-800">
                            {t.admin.price}
                            <ArrowUpDown size={12} className={sortField === 'price' ? 'text-terra-500' : 'opacity-40'} />
                          </button>
                        </th>
                        <th className="px-4 py-3 text-start">{t.admin.clicks}</th>
                        <th className="px-4 py-3 text-start">{t.admin.rating}</th>
                        <th className="px-4 py-3 text-end">{t.admin.actions}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.map((product) => (
                        <tr
                          key={product.id}
                          className={`border-t border-cream-100 hover:bg-cream-50 transition-colors ${
                            selectedIds.has(product.id) ? 'bg-forest-50/60' : ''
                          }`}
                        >
                          <td className="px-4 py-3">
                            <button
                              onClick={() => toggleSelect(product.id)}
                              className="text-forest-500 hover:text-forest-700 transition-colors"
                            >
                              {selectedIds.has(product.id) ? <CheckSquare size={18} className="text-forest-600" /> : <Square size={18} />}
                            </button>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <img src={product.image} alt="" className="w-10 h-10 rounded-lg object-cover" />
                              <div className="min-w-0">
                                <span className="text-sm font-semibold text-forest-800 line-clamp-1 block">{lang === 'he' ? product.nameHe : product.name}</span>
                                {(product as { source?: string }).source && (
                                  <span className="text-[10px] text-forest-400 uppercase tracking-wide">{(product as { source?: string }).source}</span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <Badge>{product.category}</Badge>
                          </td>
                          <td className="px-4 py-3 text-sm font-semibold text-forest-700">${product.price.toFixed(2)}</td>
                          <td className="px-4 py-3">
                            <span className="flex items-center gap-1 text-sm text-forest-600">
                              <TrendingUp size={14} className="text-terra-500" />
                              {product.clicks.toLocaleString()}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-forest-600">{product.rating.toFixed(1)} ★</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => { setEditingProduct(product); setIsAdding(false); }}
                                className="p-2 rounded-lg hover:bg-forest-50 text-forest-600 transition-colors"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button
                                onClick={() => setDeleteConfirm(product.id)}
                                className="p-2 rounded-lg hover:bg-error-50 text-error-600 transition-colors"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {view === 'ingestion' && (
          <div className="max-w-3xl mx-auto">
            <IngestionHub onImport={handleImport} affiliateConfig={affiliateConfig} />
          </div>
        )}

        {view === 'affiliate' && (
          <div className="max-w-3xl mx-auto">
            <AffiliateConfigTab
              config={affiliateConfig}
              onSave={(cfg) => setAffiliateConfig(cfg)}
            />
          </div>
        )}
      </div>

      {/* Edit/Add modal */}
      <Modal
        open={isAdding || !!editingProduct}
        onClose={() => { setIsAdding(false); setEditingProduct(null); }}
        title={editingProduct ? t.admin.editProduct : t.admin.addProduct}
        size="lg"
      >
        <ProductForm
          product={editingProduct}
          onSave={async (p) => {
            if (editingProduct) {
              await updateDbProduct(p);
            } else {
              await insertProduct({ ...p, id: `new-${Date.now()}`, clicks: 0, reviews: [], source: 'manual' });
            }
            setIsAdding(false);
            setEditingProduct(null);
          }}
          onCancel={() => { setIsAdding(false); setEditingProduct(null); }}
        />
      </Modal>

      {/* Delete confirm */}
      <Modal open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} size="sm">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-error-100 flex items-center justify-center mx-auto mb-4">
            <Trash2 className="text-error-600" size={24} />
          </div>
          <p className="text-forest-700 font-semibold mb-4">{t.admin.confirmDelete}</p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => setDeleteConfirm(null)} className="btn-ghost">{t.admin.cancel}</button>
            <button
              onClick={async () => {
                if (deleteConfirm) await deleteDbProduct(deleteConfirm);
                setDeleteConfirm(null);
              }}
              className="px-6 py-2.5 rounded-full bg-error-600 text-white font-semibold hover:bg-error-700 transition-colors"
            >
              {t.admin.deleteProduct}
            </button>
          </div>
        </div>
      </Modal>

      {/* Bulk delete confirm */}
      <Modal open={bulkDeleteConfirm} onClose={() => setBulkDeleteConfirm(false)} size="sm">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-error-100 flex items-center justify-center mx-auto mb-4">
            <Trash2 className="text-error-600" size={24} />
          </div>
          <p className="text-forest-700 font-semibold mb-2">{t.admin.confirmBulkDelete}</p>
          <p className="text-sm text-forest-500 mb-4">{selectedIds.size} {t.admin.selected}</p>
          <div className="flex gap-3 justify-center">
            <button onClick={() => setBulkDeleteConfirm(false)} className="btn-ghost">{t.admin.cancel}</button>
            <button
              onClick={handleBulkDelete}
              disabled={deleting}
              className="px-6 py-2.5 rounded-full bg-error-600 text-white font-semibold hover:bg-error-700 transition-colors disabled:opacity-50"
            >
              {deleting ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
              {t.admin.deleteSelected}
            </button>
          </div>
        </div>
      </Modal>

      {/* Duplicate detection modal */}
      <Modal open={!!pendingImport} onClose={() => { setPendingImport(null); setDuplicateInfo(null); }} size="sm">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full bg-warning-100 flex items-center justify-center mx-auto mb-4">
            <Layers className="text-warning-600" size={24} />
          </div>
          <p className="text-forest-700 font-semibold mb-2">
            {lang === 'he' ? 'מוצר דומה כבר קיים' : 'Similar product already exists'}
          </p>
          {duplicateInfo && (
            <p className="text-sm text-forest-500 mb-1">
              {lang === 'he' ? 'נמצאה התאמה לפי' : 'Matched by'}: <span className="font-semibold text-forest-700">{duplicateInfo.reason}</span>
            </p>
          )}
          {duplicateInfo && (
            <p className="text-sm text-forest-600 mb-4 line-clamp-1">
              {lang === 'he' ? duplicateInfo.existing.nameHe : duplicateInfo.existing.name}
            </p>
          )}
          <p className="text-xs text-forest-400 mb-4">
            {lang === 'he' ? 'מה תרצה לעשות?' : 'What would you like to do?'}
          </p>
          <div className="flex flex-col gap-2">
            <button
              onClick={() => resolveDuplicate('skip')}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-cream-100 text-forest-700 font-semibold hover:bg-cream-200 transition-colors text-sm"
            >
              <SkipForward size={16} /> {lang === 'he' ? 'דלג' : 'Skip'}
            </button>
            <button
              onClick={() => resolveDuplicate('merge')}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-forest-600 text-white font-semibold hover:bg-forest-700 transition-colors text-sm"
            >
              <Layers size={16} /> {lang === 'he' ? 'מזג עם קיים' : 'Merge into existing'}
            </button>
            <button
              onClick={() => resolveDuplicate('duplicate')}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-terra-600 text-white font-semibold hover:bg-terra-700 transition-colors text-sm"
            >
              <Copy size={16} /> {lang === 'he' ? 'ייבא כפילות' : 'Import as duplicate'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function ProductForm({ product, onSave, onCancel }: {
  product: Product | null;
  onSave: (p: Product) => void;
  onCancel: () => void;
}) {
  const { t } = useLang();
  const [name, setName] = useState(product?.name || '');
  const [nameHe, setNameHe] = useState(product?.nameHe || '');
  const [price, setPrice] = useState(product?.price?.toString() || '');
  const [category, setCategory] = useState(product?.category || 'dogs');
  const [description, setDescription] = useState(product?.description || '');
  const [descriptionHe, setDescriptionHe] = useState(product?.descriptionHe || '');
  const [image, setImage] = useState(product?.image || '');
  const [affiliateUrl, setAffiliateUrl] = useState(product?.affiliateUrl || '');
  const [rating, setRating] = useState(product?.rating?.toString() || '4.5');

  const handleSave = () => {
    onSave({
      ...(product || {}),
      id: product?.id || '',
      name,
      nameHe,
      price: parseFloat(price) || 0,
      category: category as Product['category'],
      subcategory: product?.subcategory || 'food',
      brand: product?.brand || 'Custom',
      rating: parseFloat(rating) || 4.5,
      reviewCount: product?.reviewCount || 0,
      image,
      description,
      descriptionHe,
      specs: product?.specs || [],
      affiliateUrl,
      tags: product?.tags || [],
      inStock: true,
      clicks: product?.clicks || 0,
      reviews: product?.reviews || [],
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="text-sm font-semibold text-forest-700 block mb-1">{t.admin.name} (EN)</label>
          <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field" />
        </div>
        <div>
          <label className="text-sm font-semibold text-forest-700 block mb-1">{t.admin.name} (HE)</label>
          <input type="text" value={nameHe} onChange={(e) => setNameHe(e.target.value)} className="input-field" dir="rtl" />
        </div>
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="text-sm font-semibold text-forest-700 block mb-1">{t.admin.price}</label>
          <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="input-field" step="0.01" />
        </div>
        <div>
          <label className="text-sm font-semibold text-forest-700 block mb-1">{t.admin.category}</label>
          <select value={category} onChange={(e) => setCategory(e.target.value as Product['category'])} className="input-field">
            <option value="dogs">Dogs</option>
            <option value="cats">Cats</option>
            <option value="rodents">Rodents</option>
            <option value="fish">Fish</option>
            <option value="birds">Birds</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-semibold text-forest-700 block mb-1">{t.admin.rating}</label>
          <input type="number" value={rating} onChange={(e) => setRating(e.target.value)} className="input-field" step="0.1" min="0" max="5" />
        </div>
      </div>
      <div>
        <label className="text-sm font-semibold text-forest-700 block mb-1">{t.admin.imageUrl}</label>
        <input type="url" value={image} onChange={(e) => setImage(e.target.value)} className="input-field" placeholder="https://..." />
      </div>
      <div>
        <label className="text-sm font-semibold text-forest-700 block mb-1">{t.admin.description} (EN)</label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="input-field resize-none" />
      </div>
      <div>
        <label className="text-sm font-semibold text-forest-700 block mb-1">{t.admin.description} (HE)</label>
        <textarea value={descriptionHe} onChange={(e) => setDescriptionHe(e.target.value)} rows={2} className="input-field resize-none" dir="rtl" />
      </div>
      <div>
        <label className="text-sm font-semibold text-forest-700 block mb-1">{t.admin.affiliateUrl}</label>
        <input type="url" value={affiliateUrl} onChange={(e) => setAffiliateUrl(e.target.value)} className="input-field" placeholder="https://..." />
      </div>
      <div className="flex gap-3 justify-end pt-2">
        <button onClick={onCancel} className="btn-ghost">{t.admin.cancel}</button>
        <button onClick={handleSave} className="btn-primary">
          <Save size={16} /> {t.admin.save}
        </button>
      </div>
    </div>
  );
}

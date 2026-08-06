import { useMemo, useSyncExternalStore } from 'react';
import { supabase } from '@/lib/supabase';
import { jsonProducts as seedProducts } from '@/data/jsonProducts';
import type { Product, SpecRow } from '@/types';

/**
 * Database row shape (snake_case from Postgres)
 */
interface DbProduct {
  id: string;
  name: string;
  name_he: string;
  brand: string | null;
  price: number;
  original_price: number | null;
  rating: number;
  review_count: number;
  image: string | null;
  description: string | null;
  description_he: string | null;
  specs: SpecRow[] | null;
  colors: string[] | null;
  affiliate_url: string | null;
  category: string;
  subcategory: string | null;
  tags: string[] | null;
  in_stock: boolean;
  featured: boolean;
  trending: boolean;
  is_new: boolean;
  clicks: number;
  source: string | null;
  created_at?: string;
}

function dbToProduct(row: DbProduct): Product {
  return {
    id: row.id,
    name: row.name,
    nameHe: row.name_he,
    brand: row.brand || '',
    price: Number(row.price),
    originalPrice: row.original_price ? Number(row.original_price) : undefined,
    rating: Number(row.rating),
    reviewCount: row.review_count || 0,
    image: row.image || '',
    description: row.description || '',
    descriptionHe: row.description_he || '',
    specs: Array.isArray(row.specs) ? row.specs : [],
    colors: Array.isArray(row.colors) ? row.colors : [],
    affiliateUrl: row.affiliate_url || '',
    category: row.category as Product['category'],
    subcategory: row.subcategory || '',
    tags: Array.isArray(row.tags) ? row.tags : [],
    inStock: row.in_stock,
    featured: row.featured,
    trending: row.trending,
    isNew: row.is_new,
    clicks: row.clicks || 0,
    reviews: [],
  };
}

function productToDb(p: Omit<Product, 'reviews'>): Omit<DbProduct, 'id' | 'created_at'> {
  return {
    name: p.name,
    name_he: p.nameHe,
    brand: p.brand || null,
    price: p.price,
    original_price: p.originalPrice ?? null,
    rating: p.rating,
    review_count: p.reviewCount,
    image: p.image || null,
    description: p.description || null,
    description_he: p.descriptionHe || null,
    specs: p.specs || [],
    colors: p.colors || [],
    affiliate_url: p.affiliateUrl || null,
    category: p.category,
    subcategory: p.subcategory || null,
    tags: p.tags || [],
    in_stock: p.inStock,
    featured: p.featured ?? false,
    trending: p.trending ?? false,
    is_new: p.isNew ?? false,
    clicks: p.clicks || 0,
    source: (p as { source?: string }).source || 'manual',
  };
}

// ─── Shared singleton store ──────────────────────────────────────────────
// A single source of truth shared across all components (admin + storefront)
// so inserts/deletes/updates are reflected everywhere instantly.

const DELETED_SEED_KEY = 'petboutique-deleted-seed-ids';

function loadDeletedSeedIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const stored = localStorage.getItem(DELETED_SEED_KEY);
    return stored ? new Set(JSON.parse(stored)) : new Set();
  } catch {
    return new Set();
  }
}

function saveDeletedSeedIds(ids: Set<string>): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(DELETED_SEED_KEY, JSON.stringify([...ids]));
}

interface StoreState {
  dbProducts: Product[];
  deletedSeedIds: Set<string>;
  loading: boolean;
  error: string | null;
}

let state: StoreState = {
  dbProducts: [],
  deletedSeedIds: loadDeletedSeedIds(),
  loading: true,
  error: null,
};

const listeners = new Set<() => void>();
let initialized = false;

function emit() {
  for (const l of listeners) l();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): StoreState {
  return state;
}

async function fetchProducts() {
  try {
    state = { ...state, loading: true };
    emit();
    const { data, error: fetchError } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchError) throw fetchError;

    const mapped = (data as DbProduct[]).map(dbToProduct);
    state = { ...state, dbProducts: mapped, loading: false, error: null };
    emit();
  } catch (err) {
    state = { ...state, loading: false, error: err instanceof Error ? err.message : 'Failed to load products' };
    emit();
  }
}

function ensureInit() {
  if (initialized) return;
  initialized = true;
  fetchProducts();
}

async function insertProduct(product: Product): Promise<Product | null> {
  try {
    const dbRow = productToDb(product);
    const { data, error: insertError } = await supabase
      .from('products')
      .insert(dbRow)
      .select('*')
      .single();

    if (insertError) throw insertError;

    const newProduct = dbToProduct(data as DbProduct);
    state = { ...state, dbProducts: [newProduct, ...state.dbProducts] };
    emit();
    return newProduct;
  } catch (err) {
    state = { ...state, error: err instanceof Error ? err.message : 'Failed to insert product' };
    emit();
    return null;
  }
}

async function updateProduct(product: Product): Promise<Product | null> {
  try {
    const dbRow = productToDb(product);
    const { data, error: updateError } = await supabase
      .from('products')
      .update(dbRow)
      .eq('id', product.id)
      .select('*')
      .single();

    if (updateError) throw updateError;

    const updated = dbToProduct(data as DbProduct);
    state = { ...state, dbProducts: state.dbProducts.map((p) => (p.id === updated.id ? updated : p)) };
    emit();
    return updated;
  } catch (err) {
    state = { ...state, error: err instanceof Error ? err.message : 'Failed to update product' };
    emit();
    return null;
  }
}

async function deleteProduct(id: string): Promise<boolean> {
  const isDbProduct = state.dbProducts.some((p) => p.id === id);

  if (isDbProduct) {
    try {
      const { error: deleteError } = await supabase.from('products').delete().eq('id', id);
      if (deleteError) throw deleteError;
    } catch (err) {
      state = { ...state, error: err instanceof Error ? err.message : 'Failed to delete product' };
      emit();
      return false;
    }
  }

  const nextDeleted = new Set(state.deletedSeedIds);
  nextDeleted.add(id);
  saveDeletedSeedIds(nextDeleted);
  state = {
    ...state,
    dbProducts: state.dbProducts.filter((p) => p.id !== id),
    deletedSeedIds: nextDeleted,
  };
  emit();
  return true;
}

async function deleteProducts(ids: string[]): Promise<number> {
  const dbIds = ids.filter((id) => state.dbProducts.some((p) => p.id === id));
  const seedIds = ids.filter((id) => !state.dbProducts.some((p) => p.id === id));

  if (dbIds.length > 0) {
    try {
      const { error: deleteError } = await supabase.from('products').delete().in('id', dbIds);
      if (deleteError) throw deleteError;
    } catch (err) {
      state = { ...state, error: err instanceof Error ? err.message : 'Failed to delete products' };
      emit();
      return 0;
    }
  }

  const nextDeleted = new Set(state.deletedSeedIds);
  for (const id of ids) nextDeleted.add(id);
  saveDeletedSeedIds(nextDeleted);
  state = {
    ...state,
    dbProducts: state.dbProducts.filter((p) => !ids.includes(p.id)),
    deletedSeedIds: nextDeleted,
  };
  emit();
  return ids.length;
}

export function useProducts() {
  ensureInit();
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const allProducts = useMemo(() => {
    const dbIds = new Set(snapshot.dbProducts.map((p) => p.id));
    const seeds = seedProducts.filter((p) => !dbIds.has(p.id) && !snapshot.deletedSeedIds.has(p.id));
    return [...snapshot.dbProducts, ...seeds];
  }, [snapshot.dbProducts, snapshot.deletedSeedIds]);

  return {
    products: allProducts,
    dbProducts: snapshot.dbProducts,
    loading: snapshot.loading,
    error: snapshot.error,
    refetch: fetchProducts,
    insertProduct,
    updateProduct,
    deleteProduct,
    deleteProducts,
  };
}

// Export raw functions for non-hook contexts (e.g. duplicate checking)
export { insertProduct, updateProduct, deleteProduct, deleteProducts, fetchProducts as refetchProducts };

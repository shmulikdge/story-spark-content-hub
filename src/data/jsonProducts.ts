import type { Product } from '@/types';

interface JsonProduct {
  id: string;
  title: string;
  price: number;
  currency: string;
  image: string;
  url: string;
  category: string;
}

const CATEGORY_MAP: Record<string, string> = {
  'Bath & Grooming': 'bath-grooming',
  'Beds & Furniture': 'beds-furniture',
};

function inferSubcategory(title: string, categoryId: string): string {
  const t = title.toLowerCase();
  if (categoryId === 'bath-grooming') {
    if (/dryer|drying|blow/.test(t)) return 'drying';
    if (/spa|ozone|jacuzzi/.test(t)) return 'spa';
    if (/brush|comb|groom|glove|deshe|shampoo|foam|collar|wipe/.test(t)) return 'grooming';
    return 'bath';
  }
  if (categoryId === 'beds-furniture') {
    if (/car seat|car pet|booster|central control/.test(t)) return 'car-seats';
    if (/stair|ramp|ladder|step/.test(t)) return 'stairs-ramps';
    if (/cooling|ice|cold pad|cool mat/.test(t)) return 'cooling';
    if (/house|cave|tent|hut|nest|kennel/.test(t)) return 'houses';
    if (/mat|pad|blanket|cushion|pillow|towel/.test(t)) return 'mats';
    return 'beds';
  }
  return '';
}

import jsonData from './products.json';

const rawProducts = (jsonData as JsonProduct[]).filter(
  (p) => p && p.id && p.title && p.image && p.url
);

export const jsonProducts: Product[] = rawProducts.map((p, idx) => {
  const categoryId = CATEGORY_MAP[p.category] || 'bath-grooming';
  return {
    id: `json-${p.id}`,
    name: p.title,
    nameHe: p.title,
    brand: '',
    price: p.price,
    originalPrice: undefined,
    rating: 0,
    reviewCount: 0,
    image: p.image,
    description: '',
    descriptionHe: '',
    specs: [],
    colors: [],
    variants: [],
    affiliateUrl: p.url,
    category: categoryId as Product['category'],
    subcategory: inferSubcategory(p.title, categoryId),
    tags: [],
    inStock: true,
    featured: idx < 8,
    trending: idx >= 8 && idx < 16,
    isNew: idx < 20,
    clicks: 0,
    reviews: [],
    source: 'json',
  };
});

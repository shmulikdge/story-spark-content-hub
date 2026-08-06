import type { CategoryInfo } from '@/types';

export const categories: CategoryInfo[] = [
  {
    id: 'bath-grooming',
    emoji: '🛁',
    image: 'https://images.pexels.com/photos/4587955/pexels-photo-4587955.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    subcategories: [
      { id: 'bath', labelKey: 'bath' },
      { id: 'grooming', labelKey: 'grooming' },
      { id: 'drying', labelKey: 'drying' },
      { id: 'spa', labelKey: 'spa' },
    ],
  },
  {
    id: 'beds-furniture',
    emoji: '🛏️',
    image: 'https://images.pexels.com/photos/8229711/pexels-photo-8229711.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    subcategories: [
      { id: 'beds', labelKey: 'beds' },
      { id: 'mats', labelKey: 'mats' },
      { id: 'cooling', labelKey: 'cooling' },
      { id: 'houses', labelKey: 'houses' },
      { id: 'car-seats', labelKey: 'car-seats' },
      { id: 'stairs-ramps', labelKey: 'stairs-ramps' },
    ],
  },
];

export const categoryEmojis: Record<string, string> = {
  'bath-grooming': '🛁',
  'beds-furniture': '🛏️',
};

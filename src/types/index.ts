export type CategoryId =
  | 'bath-grooming'
  | 'beds-furniture'
  | 'dogs'
  | 'cats'
  | 'rodents'
  | 'fish'
  | 'birds';

export type SubCategoryId =
  | 'bath' | 'grooming' | 'drying' | 'spa'
  | 'beds' | 'mats' | 'cooling' | 'houses' | 'car-seats' | 'stairs-ramps';

export interface SpecRow {
  label: string;
  value: string;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  date: string;
  title: string;
  body: string;
  verified: boolean;
}

export interface Product {
  id: string;
  category: CategoryId;
  subcategory: string;
  name: string;
  nameHe: string;
  brand: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  image: string;
  images?: string[];
  description: string;
  descriptionHe: string;
  specs: SpecRow[];
  colors?: string[];
  variants?: string[];
  affiliateUrl: string;
  tags: string[];
  inStock: boolean;
  featured?: boolean;
  trending?: boolean;
  isNew?: boolean;
  clicks: number;
  reviews: Review[];
  source?: string;
}

export interface Article {
  id: string;
  title: string;
  titleHe: string;
  excerpt: string;
  excerptHe: string;
  author: string;
  date: string;
  readTime: number;
  category: string;
  image: string;
  content: ArticleSection[];
}

export interface ArticleSection {
  heading: string;
  headingHe?: string;
  body: string;
  bodyHe?: string;
  isCuratorsTouch?: boolean;
}

export interface VideoCourse {
  id: string;
  title: string;
  titleHe: string;
  description: string;
  descriptionHe: string;
  thumbnail: string;
  duration: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  category: CategoryId;
  lessons: number;
  embedUrl: string;
}

export interface PartnerService {
  id: string;
  icon: string;
  titleKey: 'insurance' | 'walking' | 'pension';
  descriptionKey: 'insuranceDesc' | 'walkingDesc' | 'pensionDesc';
  image: string;
  features: string[];
  ctaUrl: string;
  rating: number;
}

export interface CommunityPost {
  id: string;
  petName: string;
  ownerName: string;
  petType: string;
  title: string;
  story: string;
  image: string;
  likes: number;
  date: string;
  product?: string;
}

export interface PollOption {
  id: string;
  label: string;
  emoji: string;
  votes: number;
}

export interface CategoryInfo {
  id: CategoryId;
  emoji: string;
  image: string;
  subcategories: { id: string; labelKey: string }[];
}

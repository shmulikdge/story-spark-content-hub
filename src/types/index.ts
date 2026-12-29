import type { PetId } from '@/data/taxonomy';

export type { Product, ProductDraft } from './product';

export interface Article {
  id: string;
  title: string;
  titleHe: string;
  excerpt: string;
  excerptHe: string;
  author: string;
  date: string;
  /** תאריך עדכון אחרון אמיתי (מהמסד), אם קיים. */
  updatedAt?: string;
  readTime: number;
  category: string;
  image: string;
  /** טקסט חלופי לתמונה (נגישות ו-SEO). אם חסר, משתמשים בכותרת. */
  imageAlt?: string;
  content: ArticleSection[];
  /** קישורים לקטגוריות בחנות שקשורות למאמר (מוצגים בסוף המאמר). */
  shopLinks?: ArticleShopLink[];
  /** תת-קטגוריה של מאמרים בתוך החיה, למשל "אילוף והתנהגות". */
  topic?: string;
  /** טיפ אישי מהניסיון, מוצג בתיבה מעוצבת בסוף המאמר. */
  personalTip?: string;
  /** כיסוי מאויר (אימוג'י על רקע צבעוני) במקום תמונה. אם חסר, משתמשים ב-image. */
  cover?: { emoji: string; hue: number };
  /** תיאור meta ל-SEO (אם ריק, משתמשים בתקציר). */
  metaDescription?: string;
  tags?: string[];
  /** מוצרים שהמנהל קישר למאמר (מוצגים בבלוק "מוצרים מומלצים"). */
  relatedProductIds?: string[];
}

export interface ArticleShopLink {
  label: string;
  pet: string;
  category: string;
  sub?: string;
}

export interface ArticleSection {
  heading: string;
  headingHe?: string;
  body: string;
  bodyHe?: string;
  isCuratorsTouch?: boolean;
}

export interface Lesson {
  order: number;
  title: string;
  youtubeId: string;
  duration?: string;
  summary?: string;
  creatorName?: string;
  sourceUrl?: string;
}

export interface VideoCourse {
  id: string;
  /** מזהה בכתובת /academy/:slug */
  slug: string;
  /** course = קורס עם שיעורים; video = סרטון בודד */
  kind: 'course' | 'video';
  creatorName?: string;
  sourceUrl?: string;
  lessonList: Lesson[];
  title: string;
  titleHe: string;
  description: string;
  descriptionHe: string;
  thumbnail: string;
  duration: string;
  level: 'beginner' | 'intermediate' | 'advanced';
  category: PetId;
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

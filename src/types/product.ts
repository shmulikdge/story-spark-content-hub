import type { PetId } from "@/data/taxonomy";
import type { ColorVariant } from "@/lib/colors";

export interface Product {
  id: string;
  aliexpressProductId: string | null;
  title: string;
  description: string;
  price: number | null;
  originalPrice: number | null;
  imageUrl: string;
  affiliateLink: string;
  rating: number | null;
  category: string;
  subcategory: string;
  petTypes: PetId[];
  colors: string[];
  /** מאפיינים להסקה מטקסט, עריכה ידנית או ניתוח תמונה ב-AI. */
  shapes: string[];
  materials: string[];
  originalTitle: string | null;
  /** slug של החנות/תוכנית השותפים (aliexpress, shein, ebay...). */
  source: string;
  /** שם תצוגה למקור מותאם שאינו ברשימה המובנית. */
  sourceLabel: string | null;
  createdAt: string;
  /** false = הוסתר כי אינו זמין יותר ב-AliExpress. מוצג רק למנהל. */
  isActive: boolean;
  /** וריאציות צבע מ-AliExpress (עם תמונה כשקיימת). ריק אם אין. */
  colorVariants: ColorVariant[];
  /** שדות עריכה (אופציונליים): "מתאים במיוחד ל...", יתרונות/חסרונות, סיכום מקורי ו-SEO. */
  bestFor?: string;
  pros?: string[];
  cons?: string[];
  summaryHe?: string;
  seoTitle?: string;
  seoDescription?: string;
  /** ברקוד/מק"ט לאיחוד מוצרים בין חנויות. */
  eanUpcSku?: string;
  /** תגיות סינון מובנות (אוטומטיות, עם עקיפה ידנית). */
  petSize?: "small" | "medium" | "large" | "all" | null;
  useCases?: string[];
  notFor?: string;
  /** true = התגיות נערכו ידנית וה-auto-tagger לא דורס אותן. */
  tagsManual?: boolean;
}

/** מוצר לפני שמירה (חדש או בעריכה). שדות הסנכרון (isActive, colorVariants) נכתבים רק מהשרת. */
export type ProductDraft = Omit<Product, "id" | "createdAt" | "isActive" | "colorVariants"> & { id?: string };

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
  createdAt: string;
  /** false = הוסתר כי אינו זמין יותר ב-AliExpress. מוצג רק למנהל. */
  isActive: boolean;
  /** וריאציות צבע מ-AliExpress (עם תמונה כשקיימת). ריק אם אין. */
  colorVariants: ColorVariant[];
}

/** מוצר לפני שמירה (חדש או בעריכה). שדות הסנכרון (isActive, colorVariants) נכתבים רק מהשרת. */
export type ProductDraft = Omit<Product, "id" | "createdAt" | "isActive" | "colorVariants"> & { id?: string };

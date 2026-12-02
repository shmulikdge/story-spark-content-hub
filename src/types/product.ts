import type { PetId } from "@/data/taxonomy";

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
  originalTitle: string | null;
  createdAt: string;
}

/** מוצר לפני שמירה (חדש או בעריכה). */
export type ProductDraft = Omit<Product, "id" | "createdAt"> & { id?: string };

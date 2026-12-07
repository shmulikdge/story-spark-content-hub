import { supabase } from "@/integrations/supabase/client";
import type { Product } from "@/types/product";

export interface AffiliateProduct {
  aliexpressProductId: string;
  title: string;
  price: number | null;
  originalPrice: number | null;
  imageUrl: string;
  affiliateLink: string;
  rating: number | null;
}

export function affiliateProduct(p: AffiliateProduct): Product {
  return { ...p, id: `ae-${p.aliexpressProductId}`, originalTitle: p.title, description: "", category: "", subcategory: "", petTypes: [], colors: [], createdAt: "" };
}

export async function invokeAliExpress<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>("fetch-aliexpress-product", { body });
  if (error) {
    const response = (error as { context?: Response }).context;
    if (response) {
      try {
        const payload = await response.json();
        if (payload?.error) throw new Error(String(payload.error));
      } catch (e) {
        if (e instanceof Error && !(e instanceof SyntaxError)) throw e;
      }
    }
    throw new Error("לא ניתן להתחבר ל-AliExpress כרגע. נסו שוב מאוחר יותר");
  }
  if (!data) throw new Error("לא התקבלו נתונים מ-AliExpress");
  return data;
}

export async function searchAliExpress(keywords: string, page = 1) {
  const result = await invokeAliExpress<{ products: AffiliateProduct[]; hasMore: boolean; total: number }>({ action: "query", keywords, page });
  return { ...result, products: result.products.map(affiliateProduct) };
}

export async function getAliExpressProduct(id: string) {
  const result = await invokeAliExpress<{ product: AffiliateProduct }>({ action: "detail", input: id });
  return affiliateProduct(result.product);
}

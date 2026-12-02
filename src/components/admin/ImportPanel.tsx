import { useState } from "react";
import { Loader2, Wand2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { ProductDraft } from "@/types/product";
import { emptyProduct } from "@/components/admin/ProductForm";

interface Imported {
  aliexpressProductId: string;
  title: string;
  price: number | null;
  originalPrice: number | null;
  imageUrl: string;
  affiliateLink: string;
  rating: number | null;
}

async function errorMessage(error: unknown): Promise<string> {
  const ctx = (error as { context?: Response })?.context;
  if (ctx && typeof ctx.json === "function") {
    try {
      const body = await ctx.json();
      if (body?.error) return String(body.error);
    } catch { /* ignore */ }
  }
  return error instanceof Error ? error.message : "הייבוא נכשל";
}

/** הדבקת קישור -> שליפה דרך ה-Edge Function -> פתיחת הטופס לעריכה ושמירה. */
export function ImportPanel({ onImported }: { onImported: (draft: ProductDraft) => void }) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true);
    setError("");
    const { data, error: fnError } = await supabase.functions.invoke<{ product: Imported }>("fetch-aliexpress-product", {
      body: { input },
    });
    setBusy(false);
    if (fnError || !data?.product) return setError(await errorMessage(fnError));
    const p = data.product;
    onImported({
      ...emptyProduct(),
      aliexpressProductId: p.aliexpressProductId,
      // הכותרת נשארת באנגלית עד שתתרגמו, והמקור נשמר לעיון
      title: p.title,
      originalTitle: p.title,
      price: p.price,
      originalPrice: p.originalPrice,
      imageUrl: p.imageUrl,
      affiliateLink: p.affiliateLink,
      rating: p.rating,
    });
    setInput("");
  };

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (input.trim()) void run(); }}
      className="rounded-2xl bg-white border border-cream-200 p-4 mb-6 space-y-3"
    >
      <h2 className="font-semibold text-forest-800 flex items-center gap-2"><Wand2 size={18} aria-hidden /> ייבוא אוטומטי מ-AliExpress</h2>
      <div className="flex flex-wrap gap-2">
        <input
          dir="ltr"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="הדביקו קישור למוצר או מזהה מוצר"
          className="input-field flex-1 min-w-64"
          aria-label="קישור או מזהה מוצר"
        />
        <button type="submit" disabled={busy || !input.trim()} className="btn-primary text-sm disabled:opacity-60">
          {busy && <Loader2 className="w-4 h-4 animate-spin" />} שליפת פרטים
        </button>
      </div>
      {error && <p role="alert" className="text-sm text-error-600 font-semibold">{error}</p>}
      <p className="text-xs text-forest-400">
        הפרטים ייפתחו בטופס לעריכה (תרגום, קטגוריה, תת-קטגוריה) לפני השמירה. אם מפתחות ה-API עדיין לא הוגדרו, השתמשו ב"הוספה ידנית".
      </p>
    </form>
  );
}

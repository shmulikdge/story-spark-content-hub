import { useState } from "react";
import { galleryItems } from "@/lib/productFacts";
import type { Product } from "@/types/product";

/** גלריה: תמונה ראשית + תמונות ממוזערות (כולל תמונת כל צבע כשקיימת). בחירה בתמונה מחליפה את הראשית. */
export function ProductGallery({ product }: { product: Product }) {
  const items = galleryItems(product);
  const [i, setI] = useState(0);
  const cur = items[Math.min(i, Math.max(items.length - 1, 0))];
  return (
    <div className="space-y-3" data-testid="product-gallery">
      <div className="aspect-square rounded-3xl overflow-hidden bg-white border border-cream-200">
        {cur && <img src={cur.url} alt={cur.label ? `${product.title} - ${cur.label}` : product.title} width={800} height={800} fetchPriority="high" className="w-full h-full object-contain" />}
      </div>
      {items.length > 1 && (
        <ul className="flex gap-2 overflow-x-auto pb-1" aria-label="תמונות נוספות">
          {items.map((it, idx) => (
            <li key={it.url}>
              <button type="button" onClick={() => setI(idx)} aria-label={it.label ? `הצגת תמונה: ${it.label}` : `תמונה ${idx + 1}`} aria-pressed={idx === i}
                className={`block h-16 w-16 overflow-hidden rounded-xl border bg-white ${idx === i ? "border-forest-600 ring-2 ring-forest-600" : "border-cream-300"}`}>
                <img src={it.url} alt="" loading="lazy" width={64} height={64} className="h-full w-full object-cover" />
              </button>
              {it.label && <span className="mt-0.5 block max-w-16 truncate text-center text-[10px] text-forest-500">{it.label}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

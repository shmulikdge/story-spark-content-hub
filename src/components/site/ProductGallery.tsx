import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { galleryItems } from "@/lib/productFacts";
import { imageKey } from "@/lib/images";
import type { Product } from "@/types/product";

/**
 * גלריה: תמונה ראשית + תמונות ממוזערות (כולל תמונות צבע/וריאנט), חיצים, מקלדת והחלקה במובייל.
 * selectedUrl: תמונה שנבחרה מבחוץ (למשל בחירת וריאנט) והיא מחליפה את הראשית.
 */
export function ProductGallery({ product, selectedUrl }: { product: Product; selectedUrl?: string }) {
  const items = galleryItems(product);
  const [i, setI] = useState(0);
  const touch = useRef<number | null>(null);
  const last = Math.max(items.length - 1, 0);
  const go = (n: number) => setI(Math.min(last, Math.max(0, n)));
  useEffect(() => {
    if (!selectedUrl) return;
    const idx = items.findIndex((it) => imageKey(it.url) === imageKey(selectedUrl));
    if (idx >= 0) setI(idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedUrl]);
  const cur = items[Math.min(i, last)];
  // RTL: "הבא" הוא שמאלה. החלקה שמאלה = הבא
  const onTouchEnd = (x: number) => {
    if (touch.current === null) return;
    const dx = x - touch.current; touch.current = null;
    if (Math.abs(dx) < 40) return;
    go(dx < 0 ? i + 1 : i - 1);
  };
  return (
    <div className="space-y-3" data-testid="product-gallery">
      <div
        className="relative aspect-square rounded-3xl overflow-hidden bg-white border border-cream-200 touch-pan-y"
        tabIndex={items.length > 1 ? 0 : undefined}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") go(i + 1); if (e.key === "ArrowRight") go(i - 1); }}
        onTouchStart={(e) => { touch.current = e.touches[0]?.clientX ?? null; }}
        onTouchEnd={(e) => onTouchEnd(e.changedTouches[0]?.clientX ?? 0)}
      >
        {cur && <img src={cur.url} alt={cur.label ? `${product.title} - ${cur.label}` : product.title} width={800} height={800} fetchPriority="high" className="w-full h-full object-contain" />}
        {items.length > 1 && (
          <>
            <button type="button" aria-label="התמונה הבאה" disabled={i >= last} onClick={() => go(i + 1)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 shadow disabled:opacity-30"><ChevronLeft size={18} /></button>
            <button type="button" aria-label="התמונה הקודמת" disabled={i <= 0} onClick={() => go(i - 1)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 shadow disabled:opacity-30"><ChevronRight size={18} /></button>
            <span className="absolute bottom-2 left-2 rounded-full bg-white/80 px-2 py-0.5 text-xs text-forest-700" aria-live="polite">{i + 1} / {items.length}</span>
          </>
        )}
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

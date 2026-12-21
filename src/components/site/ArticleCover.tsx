import { useState } from 'react';
import { PawPrint } from 'lucide-react';
import type { Article } from '@/types';
import { PetIcon } from '@/components/site/PetIcon';

/**
 * כיסוי מאמר. תמונה אמיתית מקבלת טעינה עצלה ו-fallback נקי אם נכשלה.
 * מאמר ללא תמונה אמיתית מציג רקע גרדיאנט עדין עם אייקון וקטור של הנושא (בלי אימוג'י).
 */
export function ArticleCover({ article, className = '', emojiSize = 'text-7xl' }: { article: Article; className?: string; emojiSize?: string }) {
  const [failed, setFailed] = useState(false);
  const px = emojiSize.includes('9xl') ? 72 : emojiSize.includes('5xl') ? 36 : 52;

  if (!article.cover && !failed) {
    return (
      <img
        src={article.image}
        alt={article.imageAlt || article.titleHe}
        width={1200}
        height={675}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }
  const hue = article.cover?.hue ?? 150;
  return (
    <div
      aria-hidden
      className={`w-full h-full flex items-center justify-center ${className}`}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 30% 88%), hsl(${(hue + 30) % 360} 32% 74%))` }}
    >
      {article.category ? (
        <PetIcon id={article.category} size={px} className="text-forest-700/60" />
      ) : (
        <PawPrint size={px} strokeWidth={1.5} className="text-forest-700/60" />
      )}
    </div>
  );
}

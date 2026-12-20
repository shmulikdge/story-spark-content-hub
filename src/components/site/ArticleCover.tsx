import type { Article } from '@/types';

/** כיסוי מאמר: תמונה אמיתית אם אין כיסוי מאויר, אחרת אימוג'י גדול על רקע צבעוני לפי נושא. */
export function ArticleCover({ article, className = '', emojiSize = 'text-7xl' }: { article: Article; className?: string; emojiSize?: string }) {
  if (!article.cover) {
    return <img src={article.image} alt={article.imageAlt || article.titleHe} width={1200} height={675} loading="lazy" decoding="async" className={`w-full h-full object-cover ${className}`} />;
  }
  const { emoji, hue } = article.cover;
  return (
    <div
      aria-hidden
      className={`w-full h-full flex items-center justify-center ${className}`}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 55% 82%), hsl(${(hue + 40) % 360} 60% 68%))` }}
    >
      <span className={`${emojiSize} drop-shadow-sm select-none`}>{emoji}</span>
    </div>
  );
}

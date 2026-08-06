import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  size?: 'sm' | 'md' | 'lg';
  showValue?: boolean;
  count?: number;
}

export function StarRating({ rating, size = 'sm', showValue = false, count }: StarRatingProps) {
  const sizes = { sm: 14, md: 18, lg: 24 };
  const starSize = sizes[size];

  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center">
        {[1, 2, 3, 4, 5].map((i) => {
          const fill = Math.max(0, Math.min(1, rating - (i - 1)));
          return (
            <div key={i} className="relative" style={{ width: starSize, height: starSize }}>
              <Star size={starSize} className="absolute inset-0 text-cream-300" fill="currentColor" />
              <div className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star size={starSize} className="text-terra-500" fill="currentColor" />
              </div>
            </div>
          );
        })}
      </div>
      {showValue && (
        <span className="text-sm font-semibold text-forest-700 ml-1">{rating.toFixed(1)}</span>
      )}
      {count !== undefined && (
        <span className="text-xs text-forest-400 ml-1">({count})</span>
      )}
    </div>
  );
}

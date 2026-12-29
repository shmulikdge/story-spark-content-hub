import { useState } from 'react';
import { PetIcon } from './PetIcon';

interface ProductImageProps {
  src?: string | null;
  alt: string;
  /** סוג החיה, לציור הגיבוי. */
  pet?: string | null;
  className?: string;
  /** התמונה הראשונה בעמוד — נטענת בעדיפות. */
  priority?: boolean;
}

/**
 * תמונת מוצר עם גיבוי מותגי.
 * תמונות הספקים (AliExpress וכו') פגות תוקף או חוסמות הטמעה, ואז במקום מלבן ריק
 * מוצג איור חיה בגוון המותג עם הסבר קצר. כך הכרטיס נשאר יציב והגריד לא "מתפרק".
 */
export function ProductImage({ src, alt, pet, className = '', priority = false }: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex h-full w-full flex-col items-center justify-center gap-1.5 bg-cream-100 text-forest-400 ${className}`}
      >
        <PetIcon id={pet ?? undefined} size={40} className="opacity-50" />
        <span className="text-[11px] font-medium">התמונה לא זמינה</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      onError={() => setFailed(true)}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}

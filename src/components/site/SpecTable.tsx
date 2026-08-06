import type { SpecRow } from '@/types';
import { useLang } from '@/i18n/LanguageContext';

interface SpecTableProps {
  specs: SpecRow[];
}

const SPEC_LABELS_HE: Record<string, string> = {
  'Dimensions': 'מידות',
  'Material': 'חומר',
  'Weight': 'משקל',
  'Model': 'דגם',
  'Color Options': 'אפשרויות צבע',
  'Color': 'צבע',
  'Variant': 'דגם',
  'Brand': 'מותג',
  'Size': 'גודל',
  'Capacity': 'קיבולת',
  'Quantity': 'כמות',
  'Type': 'סוג',
  'Style': 'סגנון',
  'Features': 'תכונות',
  'Package Includes': 'כולל חבילה',
  'Recommended For': 'מומלץ ל',
  'Age Range': 'טווח גילאים',
  'Breed Size': 'גודל גזע',
  'Flavor': 'טעם',
  'Ingredients': 'מרכיבים',
  'Warranty': 'אחריות',
  'Care Instructions': 'הוראות טיפול',
  'Origin': 'מקור',
};

export function SpecTable({ specs }: SpecTableProps) {
  const { lang } = useLang();
  const labelFor = (label: string) =>
    lang === 'he' ? (SPEC_LABELS_HE[label] || label) : label;

  return (
    <div className="overflow-hidden rounded-xl border border-cream-200">
      <table className="w-full">
        <tbody>
          {specs.map((spec, i) => (
            <tr
              key={spec.label}
              className={i % 2 === 0 ? 'bg-cream-50' : 'bg-white/50'}
            >
              <td className="px-4 py-3 text-sm font-semibold text-forest-700 w-1/3">{labelFor(spec.label)}</td>
              <td className="px-4 py-3 text-sm text-forest-600">{spec.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

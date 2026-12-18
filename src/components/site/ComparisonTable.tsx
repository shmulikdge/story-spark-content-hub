export interface ComparisonRow {
  name: string;
  /** ערכי העמודות, באותו סדר של columns */
  values: string[];
  /** מסמן את ה"בחירה המומלצת" */
  pick?: boolean;
  href?: string;
}

interface Props {
  title?: string;
  columns: string[];
  rows: ComparisonRow[];
}

/** טבלת "בחירה מהירה" / השוואה. קלה, נגללת אופקית במובייל, וקישורים חיצוניים מסומנים כשותפים. */
export function ComparisonTable({ title, columns, rows }: Props) {
  if (!rows.length) return null;
  return (
    <div className="my-8 overflow-x-auto rounded-2xl border border-cream-200" data-testid="comparison-table">
      <table className="w-full text-start text-sm">
        {title && <caption className="p-3 text-start font-display text-lg font-semibold text-forest-800">{title}</caption>}
        <thead className="bg-cream-100 text-forest-700">
          <tr>
            <th scope="col" className="p-3 text-start">מוצר</th>
            {columns.map((c) => (
              <th key={c} scope="col" className="p-3 text-start">{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className={r.pick ? "bg-terra-500/5" : undefined}>
              <th scope="row" className="p-3 text-start font-semibold text-forest-800">
                {r.href ? (
                  <a href={r.href} target="_blank" rel="sponsored noopener noreferrer" className="underline">{r.name}</a>
                ) : r.name}
                {r.pick && <span className="ms-2 rounded-full bg-terra-500 px-2 py-0.5 text-xs text-white">מומלץ</span>}
              </th>
              {r.values.map((v, i) => (
                <td key={i} className="p-3 text-forest-600">{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

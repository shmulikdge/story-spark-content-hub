import { parseBlocks } from "@/lib/articleFormat";

/** גוף פסקה: פסקאות, רשימות וטבלאות. טקסט רגיל מוצג כמו קודם. */
export function ArticleBody({ text }: { text: string }) {
  return (
    <div className="space-y-4 text-forest-700 leading-relaxed">
      {parseBlocks(text).map((b, i) => {
        if (b.type === "p") return <p key={i} className="whitespace-pre-line">{b.text}</p>;
        if (b.type === "ul") return <ul key={i} className="list-disc ps-6 space-y-1">{b.items.map((x, j) => <li key={j}>{x}</li>)}</ul>;
        if (b.type === "ol") return <ol key={i} className="list-decimal ps-6 space-y-1">{b.items.map((x, j) => <li key={j}>{x}</li>)}</ol>;
        return (
          <div key={i} className="overflow-x-auto">
            <table className="w-full text-sm border border-cream-200 rounded-xl">
              <thead className="bg-cream-100 text-forest-700"><tr>{b.head.map((h, j) => <th key={j} scope="col" className="px-3 py-2 text-start font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-cream-200">{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k} className="px-3 py-2">{c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

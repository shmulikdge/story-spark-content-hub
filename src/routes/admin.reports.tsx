import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AdminCard, AdminHeader } from "@/components/admin/ui";
import { supabase } from "@/integrations/supabase/client";
import { bulkSetActive } from "@/lib/catalogBulk";

export const Route = createFileRoute("/admin/reports")({ component: ReportsPage });

interface Row { id: string; product_id: string; store: string | null; note: string | null; created_at: string; status: string; products: { title: string; is_active: boolean } | null }

function ReportsPage() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["admin", "product_reports"],
    queryFn: async (): Promise<Row[]> => {
      const { data, error } = await supabase.from("product_reports" as never).select("id,product_id,store,note,created_at,status,products(title,is_active)").eq("status", "open").order("created_at", { ascending: false }).limit(300);
      if (error) throw error;
      return (data ?? []) as unknown as Row[];
    },
  });
  const done = () => qc.invalidateQueries({ queryKey: ["admin", "product_reports"] });
  const resolve = useMutation({
    mutationFn: async (productId: string) => {
      const { error } = await supabase.from("product_reports" as never).update({ status: "resolved", resolved_at: new Date().toISOString() } as never).eq("product_id", productId).eq("status", "open");
      if (error) throw error;
    }, onSuccess: done,
  });
  const hide = useMutation({
    mutationFn: async (productId: string) => {
      await bulkSetActive([productId], false);
      await supabase.from("product_reports" as never).update({ status: "resolved", resolved_at: new Date().toISOString() } as never).eq("product_id", productId).eq("status", "open");
    }, onSuccess: () => { void qc.invalidateQueries({ queryKey: ["products"] }); return done(); },
  });

  // קיבוץ לפי מוצר: כמה דיווחים, ומתי האחרון
  const groups = new Map<string, Row[]>();
  for (const r of q.data ?? []) groups.set(r.product_id, [...(groups.get(r.product_id) ?? []), r]);
  const list = [...groups.values()].sort((a, b) => b.length - a.length);
  const btn = "rounded-lg border border-cream-200 bg-white px-3 py-1.5 text-sm font-medium text-forest-700 hover:bg-forest-50";

  return (
    <div className="space-y-6">
      <AdminHeader title="דיווחי גולשים" subtitle="קישורים שבורים ומוצרים שאזלו, מקובצים לפי מוצר" />
      {q.isError && <p role="alert" className="text-red-700">טעינת הדיווחים נכשלה. ודאו שהמיגרציה product_reports הוחלה.</p>}
      {!q.isPending && list.length === 0 && !q.isError && <AdminCard><p className="p-4 text-forest-500">אין דיווחים פתוחים.</p></AdminCard>}
      {list.map((rows) => {
        const first = rows[0]!;
        return (
          <AdminCard key={first.product_id}>
            <div className="p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-forest-800">{first.products?.title ?? first.product_id} {first.products?.is_active === false && <span className="text-xs text-forest-400">(מוסתר)</span>}</h2>
                <span className="text-sm text-forest-500">{rows.length} דיווחים</span>
              </div>
              <ul className="text-sm text-forest-600 space-y-1">
                {rows.slice(0, 5).map((r) => <li key={r.id}>{new Date(r.created_at).toLocaleString("he-IL")}{r.store ? ` · ${r.store}` : ""}{r.note ? ` · ${r.note}` : ""}</li>)}
              </ul>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link to="/product/$productId" params={{ productId: first.product_id }} className={btn}>פתח מוצר</Link>
                <Link to="/admin/products" className={btn}>עריכה בניהול</Link>
                <button type="button" className={btn} disabled={hide.isPending} onClick={() => hide.mutate(first.product_id)}>הסתר מוצר</button>
                <button type="button" className={btn} disabled={resolve.isPending} onClick={() => resolve.mutate(first.product_id)}>סמן כטופל</button>
              </div>
            </div>
          </AdminCard>
        );
      })}
    </div>
  );
}

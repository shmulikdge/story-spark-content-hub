import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useServices, useServicesCrud } from "@/hooks/useContent";
import type { ServiceRecord } from "@/lib/content";
import { emptyService } from "@/lib/content";
import {
  AddButton,
  AdminCard,
  AdminHeader,
  AdminModal,
  ConfirmDialog,
  EmptyState,
  Field,
  LoadingState,
  RowActions,
  StatusBadge,
} from "@/components/admin/ui";

export const Route = createFileRoute("/admin/services")({
  component: AdminServices,
});

type Draft = Omit<ServiceRecord, "id"> & { id?: string };

function AdminServices() {
  const { data, isLoading } = useServices();
  const { create, update, remove } = useServicesCrud();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  const save = async () => {
    if (!draft) return;
    try {
      if (draft.id) await update.mutateAsync(draft as never);
      else await create.mutateAsync(draft as never);
      toast.success("השירות נשמר");
      setDraft(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "השמירה נכשלה");
    }
  };

  return (
    <div className="animate-fade-in">
      <AdminHeader
        title="ניהול שירותים"
        subtitle="שירותי שותפים המוצגים בעמוד השירותים"
        action={<AddButton label="שירות חדש" onClick={() => setDraft(emptyService())} />}
      />

      <AdminCard>
        {isLoading ? (
          <LoadingState />
        ) : !data?.length ? (
          <EmptyState text="אין עדיין שירותים." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-cream-100 text-forest-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">שירות</th>
                  <th className="px-4 py-3 font-semibold">קטגוריה</th>
                  <th className="px-4 py-3 font-semibold">דירוג</th>
                  <th className="px-4 py-3 font-semibold">סטטוס</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {data.map((s) => (
                  <tr key={s.id} className="hover:bg-cream-50">
                    <td className="px-4 py-3 font-medium text-forest-800">{s.title_he || s.title}</td>
                    <td className="px-4 py-3 text-forest-600">{s.category}</td>
                    <td className="px-4 py-3 text-forest-500">{s.rating}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={s.status} />
                    </td>
                    <td className="px-4 py-3">
                      <RowActions
                        onEdit={() =>
                          setDraft({
                            ...s,
                            features: s.features ?? [],
                            features_he: s.features_he ?? [],
                          })
                        }
                        onDelete={() => setDeleteId(s.id)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>

      {draft && (
        <AdminModal
          wide
          title={draft.id ? "עריכת שירות" : "שירות חדש"}
          onClose={() => setDraft(null)}
          onSubmit={save}
          saving={create.isPending || update.isPending}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="שם השירות (עברית)">
              <input
                required
                className="input-field"
                value={draft.title_he}
                onChange={(e) => set("title_he", e.target.value)}
              />
            </Field>
            <Field label="שם השירות (אנגלית)">
              <input
                dir="ltr"
                className="input-field"
                value={draft.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <Field label="תיאור (עברית)">
              <textarea
                rows={3}
                className="input-field"
                value={draft.description_he}
                onChange={(e) => set("description_he", e.target.value)}
              />
            </Field>
            <Field label="תיאור (אנגלית)">
              <textarea
                rows={3}
                dir="ltr"
                className="input-field"
                value={draft.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
            <Field label="יתרונות (עברית)" hint="שורה לכל יתרון">
              <textarea
                rows={5}
                className="input-field"
                value={(draft.features_he ?? []).join("\n")}
                onChange={(e) =>
                  set("features_he", e.target.value.split("\n").filter((x) => x.trim() !== ""))
                }
              />
            </Field>
            <Field label="יתרונות (אנגלית)" hint="שורה לכל יתרון">
              <textarea
                rows={5}
                dir="ltr"
                className="input-field"
                value={(draft.features ?? []).join("\n")}
                onChange={(e) =>
                  set("features", e.target.value.split("\n").filter((x) => x.trim() !== ""))
                }
              />
            </Field>
            <Field label="אייקון" hint="shield / footprints / home">
              <input
                dir="ltr"
                className="input-field"
                value={draft.icon}
                onChange={(e) => set("icon", e.target.value)}
              />
            </Field>
            <Field label="כתובת תמונה">
              <input
                dir="ltr"
                className="input-field"
                value={draft.image}
                onChange={(e) => set("image", e.target.value)}
              />
            </Field>
            <Field label="קישור להזמנה">
              <input
                dir="ltr"
                className="input-field"
                value={draft.cta_url}
                onChange={(e) => set("cta_url", e.target.value)}
              />
            </Field>
            <Field label="דירוג">
              <input
                type="number"
                step="0.1"
                min={0}
                max={5}
                className="input-field"
                value={draft.rating}
                onChange={(e) => set("rating", Number(e.target.value))}
              />
            </Field>
            <Field label="קטגוריה">
              <input
                className="input-field"
                value={draft.category}
                onChange={(e) => set("category", e.target.value)}
              />
            </Field>
            <Field label="סטטוס">
              <select
                className="input-field"
                value={draft.status}
                onChange={(e) => set("status", e.target.value as ServiceRecord["status"])}
              >
                <option value="published">מפורסם</option>
                <option value="draft">טיוטה</option>
              </select>
            </Field>
          </div>
        </AdminModal>
      )}

      {deleteId && (
        <ConfirmDialog
          text="למחוק את השירות לצמיתות?"
          onCancel={() => setDeleteId(null)}
          onConfirm={async () => {
            await remove.mutateAsync(deleteId);
            toast.success("השירות נמחק");
            setDeleteId(null);
          }}
        />
      )}
    </div>
  );
}

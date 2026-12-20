import { ImageUploader } from "@/components/admin/ImageUploader";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { useArticles, useArticlesCrud } from "@/hooks/useContent";
import type { ArticleRecord, ArticleSection } from "@/lib/content";
import { emptyArticle } from "@/lib/content";
import { seedArticlesFromCode } from "@/hooks/usePublicContent";
import { useQueryClient } from "@tanstack/react-query";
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

export const Route = createFileRoute("/admin/articles")({
  component: AdminArticles,
});

type Draft = Omit<ArticleRecord, "id"> & { id?: string };

function AdminArticles() {
  const { data, isLoading } = useArticles();
  const { create, update, remove } = useArticlesCrud();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const qc = useQueryClient();
  const [seeding, setSeeding] = useState(false);

  const seed = async () => {
    setSeeding(true);
    try {
      const n = await seedArticlesFromCode();
      void qc.invalidateQueries({ queryKey: ["articles"] });
      toast.success(n ? `יובאו ${n} מאמרים מהקוד. עכשיו אפשר לערוך אותם` : "כל המאמרים כבר במסד הנתונים");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "הייבוא נכשל");
    } finally {
      setSeeding(false);
    }
  };

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  const setSection = (i: number, patch: Partial<ArticleSection>) =>
    setDraft((d) =>
      d
        ? { ...d, content: d.content.map((s, idx) => (idx === i ? { ...s, ...patch } : s)) }
        : d,
    );

  const save = async () => {
    if (!draft) return;
    try {
      if (draft.id) {
        await update.mutateAsync(draft as never);
        toast.success("המאמר עודכן");
      } else {
        await create.mutateAsync(draft as never);
        toast.success("המאמר נוצר");
      }
      setDraft(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "השמירה נכשלה");
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await remove.mutateAsync(deleteId);
      toast.success("המאמר נמחק");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "המחיקה נכשלה");
    }
    setDeleteId(null);
  };

  return (
    <div className="animate-fade-in">
      <AdminHeader
        title="ניהול מאמרים"
        subtitle="עריכת כותרת, תקציר ותוכן המאמרים. כל שמירה מופיעה מיד באתר. בפעם הראשונה לחצו על ייבוא כדי להביא את המאמרים הקיימים לעריכה"
        action={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void seed()} disabled={seeding} className="btn-outline text-sm disabled:opacity-60">
              ייבוא מאמרים קיימים מהקוד
            </button>
            <AddButton label="מאמר חדש" onClick={() => setDraft(emptyArticle())} />
          </div>
        }
      />

      <AdminCard>
        {isLoading ? (
          <LoadingState />
        ) : !data?.length ? (
          <EmptyState text="אין עדיין מאמרים. התחילו ביצירת מאמר חדש." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-cream-100 text-forest-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">כותרת</th>
                  <th className="px-4 py-3 font-semibold">קטגוריה</th>
                  <th className="px-4 py-3 font-semibold">מחבר</th>
                  <th className="px-4 py-3 font-semibold">תאריך</th>
                  <th className="px-4 py-3 font-semibold">סטטוס</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {data.map((a) => (
                  <tr key={a.id} className="hover:bg-cream-50">
                    <td className="px-4 py-3 font-medium text-forest-800">{a.title_he || a.title}</td>
                    <td className="px-4 py-3 text-forest-600">{a.category}</td>
                    <td className="px-4 py-3 text-forest-600">{a.author}</td>
                    <td className="px-4 py-3 text-forest-500">{a.published_date}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="px-4 py-3">
                      <RowActions
                        onEdit={() => setDraft({ ...a, content: a.content ?? [] })}
                        onDelete={() => setDeleteId(a.id)}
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
          title={draft.id ? "עריכת מאמר" : "מאמר חדש"}
          onClose={() => setDraft(null)}
          onSubmit={save}
          saving={create.isPending || update.isPending}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="כותרת (עברית)">
              <input
                required
                className="input-field"
                value={draft.title_he}
                onChange={(e) => set("title_he", e.target.value)}
              />
            </Field>
            <Field label="כותרת (אנגלית)">
              <input
                className="input-field"
                dir="ltr"
                value={draft.title}
                onChange={(e) => set("title", e.target.value)}
              />
            </Field>
            <Field label="תקציר (עברית)">
              <textarea
                rows={3}
                className="input-field"
                value={draft.excerpt_he}
                onChange={(e) => set("excerpt_he", e.target.value)}
              />
            </Field>
            <Field label="תקציר (אנגלית)">
              <textarea
                rows={3}
                dir="ltr"
                className="input-field"
                value={draft.excerpt}
                onChange={(e) => set("excerpt", e.target.value)}
              />
            </Field>
            <Field label="טיפ אישי מהניסיון שלנו (אופציונלי)">
              <textarea
                rows={3}
                className="input-field"
                placeholder="משפט או שניים מהניסיון האישי שלכם. יוצג בתיבה מעוצבת בסוף המאמר"
                value={draft.personal_tip ?? ""}
                onChange={(e) => set("personal_tip", e.target.value)}
              />
            </Field>
            <Field label="מחבר">
              <input
                className="input-field"
                value={draft.author}
                onChange={(e) => set("author", e.target.value)}
              />
            </Field>
            <Field label="קטגוריה">
              <select
                className="input-field"
                value={draft.category}
                onChange={(e) => set("category", e.target.value)}
              >
                {["dogs", "cats", "rodents", "fish", "birds", "general"].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="תאריך פרסום">
              <input
                type="date"
                className="input-field"
                value={draft.published_date?.slice(0, 10) ?? ""}
                onChange={(e) => set("published_date", e.target.value)}
              />
            </Field>
            <Field label="זמן קריאה (דקות)">
              <input
                type="number"
                min={1}
                className="input-field"
                value={draft.read_time}
                onChange={(e) => set("read_time", Number(e.target.value))}
              />
            </Field>
            <div className="md:col-span-2">
              <Field label="תמונת כיסוי" hint="העלאה ל-Storage או כתובת. טקסט חלופי בעברית משפר נגישות וקידום">
                <ImageUploader folder="articles" value={draft.image} onChange={(u) => set("image", u)} alt={draft.image_alt ?? ""} onAltChange={(a) => set("image_alt", a)} />
              </Field>
            </div>
            <Field label="סטטוס">
              <select
                className="input-field"
                value={draft.status}
                onChange={(e) => set("status", e.target.value as ArticleRecord["status"])}
              >
                <option value="published">מפורסם</option>
                <option value="draft">טיוטה</option>
              </select>
            </Field>
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-forest-700">פסקאות המאמר</span>
              <button
                type="button"
                className="btn-ghost text-sm"
                onClick={() =>
                  set("content", [
                    ...draft.content,
                    { heading: "", headingHe: "", body: "", bodyHe: "" },
                  ])
                }
              >
                <Plus className="w-4 h-4" />
                הוספת פסקה
              </button>
            </div>

            <div className="space-y-4">
              {draft.content.map((section, i) => (
                <div key={i} className="rounded-2xl border border-cream-200 p-4 bg-cream-50">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-semibold text-forest-500">פסקה {i + 1}</span>
                    <button
                      type="button"
                      aria-label="מחיקת פסקה"
                      className="p-1.5 rounded-lg text-error-600 hover:bg-error-50"
                      onClick={() =>
                        set(
                          "content",
                          draft.content.filter((_, idx) => idx !== i),
                        )
                      }
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <input
                      className="input-field"
                      placeholder="כותרת פסקה (עברית)"
                      value={section.headingHe}
                      onChange={(e) => setSection(i, { headingHe: e.target.value })}
                    />
                    <input
                      dir="ltr"
                      className="input-field"
                      placeholder="Heading (English)"
                      value={section.heading}
                      onChange={(e) => setSection(i, { heading: e.target.value })}
                    />
                    <textarea
                      rows={4}
                      className="input-field"
                      placeholder="תוכן (עברית)"
                      value={section.bodyHe}
                      onChange={(e) => setSection(i, { bodyHe: e.target.value })}
                    />
                    <textarea
                      rows={4}
                      dir="ltr"
                      className="input-field"
                      placeholder="Body (English)"
                      value={section.body}
                      onChange={(e) => setSection(i, { body: e.target.value })}
                    />
                  </div>
                  <label className="mt-3 flex items-center gap-2 text-sm text-forest-600">
                    <input
                      type="checkbox"
                      checked={Boolean(section.isCuratorsTouch)}
                      onChange={(e) => setSection(i, { isCuratorsTouch: e.target.checked })}
                    />
                    פסקת "המלצת המומחה"
                  </label>
                </div>
              ))}
            </div>
          </div>
        </AdminModal>
      )}

      {deleteId && (
        <ConfirmDialog
          text="למחוק את המאמר לצמיתות?"
          onCancel={() => setDeleteId(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}

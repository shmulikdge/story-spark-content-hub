import { isPlayable } from "@/lib/video";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { useVideos, useVideosCrud } from "@/hooks/useContent";
import type { VideoRecord } from "@/lib/content";
import { emptyVideo, toYouTubeEmbed, youTubeId, youTubeThumbnail } from "@/lib/content";
import { seedVideosFromCode } from "@/hooks/usePublicContent";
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

export const Route = createFileRoute("/admin/academy")({
  component: AdminAcademy,
});

type Draft = Omit<VideoRecord, "id"> & { id?: string };

function AdminAcademy() {
  const { data, isLoading } = useVideos();
  const { create, update, remove } = useVideosCrud();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const qc = useQueryClient();
  const [seeding, setSeeding] = useState(false);

  const seed = async () => {
    setSeeding(true);
    try {
      const n = await seedVideosFromCode();
      void qc.invalidateQueries({ queryKey: ["videos"] });
      toast.success(n ? `יובאו ${n} סרטונים מהקוד. עכשיו אפשר לערוך אותם` : "כל הסרטונים כבר במסד הנתונים");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "הייבוא נכשל");
    } finally {
      setSeeding(false);
    }
  };

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((d) => (d ? { ...d, [key]: value } : d));

  const save = async () => {
    if (!draft) return;
    if (draft.embed_url.trim() && !youTubeId(draft.embed_url)) {
      toast.error("הקישור אינו קישור יוטיוב תקין. הדביקו קישור מסוג youtube.com/watch?v=... או youtu.be/...");
      return;
    }
    const payload = {
      ...draft,
      embed_url: toYouTubeEmbed(draft.embed_url),
      // אם לא הוזנה תמונה ממוזערת, נלקחת אוטומטית מהסרטון עצמו
      thumbnail: draft.thumbnail.trim() || youTubeThumbnail(draft.embed_url),
    };
    try {
      if (payload.id) {
        await update.mutateAsync(payload as never);
        toast.success("הסרטון עודכן");
      } else {
        await create.mutateAsync(payload as never);
        toast.success("הסרטון נוסף");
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
      toast.success("הסרטון נמחק");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "המחיקה נכשלה");
    }
    setDeleteId(null);
  };

  return (
    <div className="animate-fade-in">
      <AdminHeader
        title="ניהול אקדמיה וסרטוני הדרכה"
        subtitle="קורסי וידאו המוצגים בעמוד האקדמיה"
        action={
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void seed()} disabled={seeding} className="btn-outline text-sm disabled:opacity-60">
              ייבוא סרטונים קיימים מהקוד
            </button>
            <AddButton label="סרטון חדש" onClick={() => setDraft(emptyVideo())} />
          </div>
        }
      />

      <AdminCard>
        {isLoading ? (
          <LoadingState />
        ) : !data?.length ? (
          <EmptyState text="אין עדיין סרטונים. הוסיפו את הסרטון הראשון." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="bg-cream-100 text-forest-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">סרטון</th>
                  <th className="px-4 py-3 font-semibold">קטגוריה</th>
                  <th className="px-4 py-3 font-semibold">רמה</th>
                  <th className="px-4 py-3 font-semibold">אורך</th>
                  <th className="px-4 py-3 font-semibold">שיעורים</th>
                  <th className="px-4 py-3 font-semibold">סטטוס</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {data.map((v) => (
                  <tr key={v.id} className="hover:bg-cream-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {v.thumbnail && (
                          <img
                            src={v.thumbnail}
                            alt=""
                            className="w-14 h-10 rounded-lg object-cover"
                          />
                        )}
                        <span className="font-medium text-forest-800">{v.title_he || v.title}</span>
                        {!isPlayable(v.embed_url) && (
                          <span className="ms-2 rounded-full bg-terra-500/15 px-2 py-0.5 text-xs font-semibold text-terra-600">חסר קישור יוטיוב תקין</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-forest-600">{v.category}</td>
                    <td className="px-4 py-3 text-forest-600">{v.level}</td>
                    <td className="px-4 py-3 text-forest-500">{v.duration}</td>
                    <td className="px-4 py-3 text-forest-500">{v.lessons}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={v.status} />
                    </td>
                    <td className="px-4 py-3">
                      <RowActions onEdit={() => setDraft({ ...v })} onDelete={() => setDeleteId(v.id)} />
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
          title={draft.id ? "עריכת סרטון" : "סרטון חדש"}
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
            <Field label="קישור לסרטון" hint="אפשר להדביק קישור רגיל (youtube.com/watch?v=...), קישור קצר (youtu.be/...), embed או shorts. הוא יומר אוטומטית">
              <input
                dir="ltr"
                className="input-field"
                value={draft.embed_url}
                onChange={(e) => set("embed_url", e.target.value)}
              />
            </Field>
            <Field label="תמונה ממוזערת" hint="אפשר להשאיר ריק: התמונה תילקח אוטומטית מהסרטון">
              <input
                dir="ltr"
                className="input-field"
                value={draft.thumbnail}
                onChange={(e) => set("thumbnail", e.target.value)}
              />
            </Field>
            <Field label="אורך" hint="לדוגמה: 2h 45m">
              <input
                className="input-field"
                value={draft.duration}
                onChange={(e) => set("duration", e.target.value)}
              />
            </Field>
            <Field label="מספר שיעורים">
              <input
                type="number"
                min={1}
                className="input-field"
                value={draft.lessons}
                onChange={(e) => set("lessons", Number(e.target.value))}
              />
            </Field>
            <Field label="רמה">
              <select
                className="input-field"
                value={draft.level}
                onChange={(e) => set("level", e.target.value as VideoRecord["level"])}
              >
                <option value="beginner">מתחילים</option>
                <option value="intermediate">מתקדמים</option>
                <option value="advanced">מומחים</option>
              </select>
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
            <Field label="סטטוס">
              <select
                className="input-field"
                value={draft.status}
                onChange={(e) => set("status", e.target.value as VideoRecord["status"])}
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
          text="למחוק את הסרטון לצמיתות?"
          onCancel={() => setDeleteId(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}

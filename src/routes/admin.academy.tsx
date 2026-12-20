import { parseLessons, slugify, watchUrl } from "@/lib/academy";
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
interface LessonRow { title: string; url: string; duration: string; summary: string; creatorName: string }
const blankRow = (): LessonRow => ({ title: "", url: "", duration: "", summary: "", creatorName: "" });

function AdminAcademy() {
  const { data, isLoading } = useVideos();
  const { create, update, remove } = useVideosCrud();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [rows, setRows] = useState<LessonRow[]>([]);
  const openDraft = (d: Draft) => {
    setRows(parseLessons(d.lessons_data).map((l) => ({ title: l.title, url: l.youtubeId ? watchUrl(l.youtubeId) : "", duration: l.duration ?? "", summary: l.summary ?? "", creatorName: l.creatorName ?? "" })));
    setDraft(d);
  };
  const setRow = (i: number, patch: Partial<LessonRow>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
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
    const isCourse = (draft.kind ?? "video") === "course";
    const lessonsData: unknown[] = [];
    for (const [i, r] of rows.entries()) {
      if (!r.title.trim() && !r.url.trim()) continue;
      const id = r.url.trim() ? youTubeId(r.url) : "";
      if (r.url.trim() && !id) {
        toast.error(`שיעור ${i + 1}: הקישור אינו קישור יוטיוב תקין`);
        return;
      }
      lessonsData.push({ order: lessonsData.length + 1, title: r.title.trim() || `שיעור ${lessonsData.length + 1}`, youtubeId: id ?? "", duration: r.duration.trim() || undefined, summary: r.summary.trim() || undefined, creatorName: r.creatorName.trim() || undefined });
    }
    const slug = isCourse ? (draft.slug?.trim() || slugify(draft.title || draft.title_he)) : (draft.slug?.trim() || null);
    if (isCourse && !slug) {
      toast.error("לקורס נדרשת כתובת (slug): אותיות באנגלית, ספרות ומקפים");
      return;
    }
    if (slug && !/^[a-z0-9\u0590-\u05ff][a-z0-9\u0590-\u05ff-]{0,59}$/.test(slug)) {
      toast.error("הכתובת (slug) יכולה להכיל אותיות, ספרות ומקפים בלבד");
      return;
    }
    if (draft.source_url?.trim() && !/^https?:\/\//i.test(draft.source_url.trim())) {
      toast.error("קישור המקור חייב להתחיל ב-https://");
      return;
    }
    // העמודות החדשות נשלחות רק כשיש בהן ערך, כך שהשמירה ממשיכה לעבוד גם לפני הרצת המיגרציה
    const extra = isCourse || slug || draft.creator_name?.trim() || draft.source_url?.trim()
      ? { slug, kind: isCourse ? "course" : "video", creator_name: draft.creator_name?.trim() || null, source_url: draft.source_url?.trim() || null, lessons_data: lessonsData }
      : {};
    const payload = {
      ...draft,
      ...extra,
      lessons: isCourse && lessonsData.length ? lessonsData.length : draft.lessons,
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
            <AddButton label="סרטון חדש" onClick={() => openDraft(emptyVideo())} />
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
                        {!(v.kind === "course" ? parseLessons(v.lessons_data).some((l) => l.youtubeId) || isPlayable(v.embed_url) : isPlayable(v.embed_url)) && (
                          <span className="ms-2 rounded-full bg-terra-500/15 px-2 py-0.5 text-xs font-semibold text-terra-600">חסר קישור יוטיוב תקין (או שיעורים)</span>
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
                      <RowActions onEdit={() => openDraft({ ...v })} onDelete={() => setDeleteId(v.id)} />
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
            <Field label="סוג">
              <select className="input-field" value={draft.kind ?? "video"} onChange={(e) => set("kind", e.target.value as "course" | "video")}>
                <option value="video">סרטון בודד (נפתח בחלון)</option>
                <option value="course">קורס עם שיעורים (עמוד ייעודי)</option>
              </select>
            </Field>
            <Field label="כתובת בעמוד (slug)" hint="לקורס: /academy/השם. נוצר אוטומטית מהכותרת אם נשאר ריק">
              <input dir="ltr" className="input-field" value={draft.slug ?? ""} onChange={(e) => set("slug", e.target.value)} />
            </Field>
            <Field label="שם היוצר / הערוץ" hint="מוצג כקרדיט מתחת לנגן">
              <input className="input-field" value={draft.creator_name ?? ""} onChange={(e) => set("creator_name", e.target.value)} />
            </Field>
            <Field label="קישור מקור (אופציונלי)" hint="אם ריק, נגזר אוטומטית מקישור היוטיוב">
              <input dir="ltr" className="input-field" value={draft.source_url ?? ""} onChange={(e) => set("source_url", e.target.value)} />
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
          {(draft.kind ?? "video") === "course" && (
            <div className="mt-6 space-y-3" data-testid="lessons-editor">
              <h4 className="font-semibold text-forest-800">שיעורי הקורס ({rows.length})</h4>
              {rows.map((r, i) => (
                <div key={i} className="grid gap-2 rounded-xl border border-cream-200 p-3 md:grid-cols-[2rem_1fr_1fr_6rem_auto]">
                  <span className="pt-2 text-sm font-bold text-forest-500">{i + 1}</span>
                  <input className="input-field" placeholder="כותרת השיעור" value={r.title} onChange={(e) => setRow(i, { title: e.target.value })} />
                  <input dir="ltr" className="input-field" placeholder="קישור יוטיוב" value={r.url} onChange={(e) => setRow(i, { url: e.target.value })} />
                  <input className="input-field" placeholder="אורך" value={r.duration} onChange={(e) => setRow(i, { duration: e.target.value })} />
                  <div className="flex gap-1">
                    <button type="button" disabled={i === 0} onClick={() => setRows((x) => { const c = [...x]; [c[i - 1], c[i]] = [c[i]!, c[i - 1]!]; return c; })} className="btn-outline px-2 text-xs disabled:opacity-30" aria-label="הזזה למעלה">↑</button>
                    <button type="button" onClick={() => setRows((x) => x.filter((_, j) => j !== i))} className="btn-outline px-2 text-xs" aria-label="מחיקת שיעור">✕</button>
                  </div>
                  <input className="input-field md:col-start-2 md:col-span-2" placeholder="תקציר (אופציונלי)" value={r.summary} onChange={(e) => setRow(i, { summary: e.target.value })} />
                  <input className="input-field md:col-span-2" placeholder="יוצר לשיעור זה (אם שונה מהקורס)" value={r.creatorName} onChange={(e) => setRow(i, { creatorName: e.target.value })} />
                </div>
              ))}
              <button type="button" onClick={() => setRows((x) => [...x, blankRow()])} className="btn-outline text-sm">+ הוספת שיעור</button>
            </div>
          )}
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

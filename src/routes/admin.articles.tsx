import { ImageUploader } from "@/components/admin/ImageUploader";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2, Wand2, Sparkles, Loader2 } from "lucide-react";
import { supabase as fn } from "@/integrations/supabase/client";
import { useProducts } from "@/hooks/useProducts";
import { ArticleBody } from "@/components/site/ArticleBody";
import { isValidSlug, pasteToSections, slugify } from "@/lib/articleFormat";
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

/** בוחר מוצרים לקישור למאמר. */
function ProductPicker({ value, onChange }: { value: string[]; onChange: (ids: string[]) => void }) {
  const { products } = useProducts({ includeHidden: true });
  const [q, setQ] = useState("");
  const hits = q.trim() ? products.filter((p) => `${p.title} ${p.originalTitle ?? ""}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8) : [];
  const byId = (id: string) => products.find((p) => p.id === id);
  return (
    <div className="space-y-2" data-testid="product-picker">
      <input type="search" className="input-field" placeholder="חיפוש מוצר לפי שם" value={q} onChange={(e) => setQ(e.target.value)} />
      {hits.length > 0 && (
        <ul className="border border-cream-200 rounded-xl divide-y divide-cream-200 bg-white">
          {hits.map((p) => (
            <li key={p.id}>
              <button type="button" disabled={value.includes(p.id)} className="w-full text-start px-3 py-2 text-sm hover:bg-cream-50 disabled:opacity-50" onClick={() => { onChange([...value, p.id]); setQ(""); }}>
                {p.title} {value.includes(p.id) && "✓"}
              </button>
            </li>
          ))}
        </ul>
      )}
      <ul className="flex flex-wrap gap-2">
        {value.map((id) => (
          <li key={id} className="tag-pill bg-cream-100 text-forest-700 flex items-center gap-1">
            {byId(id)?.title ?? id}
            <button type="button" aria-label="הסרה" className="text-error-600" onClick={() => onChange(value.filter((x) => x !== id))}>×</button>
          </li>
        ))}
        {!value.length && <li className="text-xs text-forest-400">לא קושרו מוצרים. בלי קישור, יוצגו המלצות אוטומטיות לפי נושא.</li>}
      </ul>
    </div>
  );
}

function Preview({ d }: { d: Draft }) {
  return (
    <article dir="rtl" className="max-w-3xl mx-auto rounded-2xl border border-cream-200 bg-white p-6" data-testid="article-preview">
      {d.image && <img src={d.image} alt={d.image_alt ?? ""} className="w-full aspect-video object-cover rounded-xl mb-4" />}
      <h1 className="font-display text-3xl font-bold text-forest-800 mb-2">{d.title_he || "(ללא כותרת)"}</h1>
      <p className="text-sm text-forest-500 mb-4">{d.author} · {d.published_date?.slice(0, 10)} · {d.read_time} דק' קריאה</p>
      {d.excerpt_he && <p className="text-lg text-forest-600 font-medium border-s-4 border-terra-500 ps-4 mb-6">{d.excerpt_he}</p>}
      <div className="space-y-6">
        {d.content.map((s, i) => (
          <section key={i}>
            {s.headingHe && <h2 className="font-display text-xl font-semibold text-forest-800 mb-2">{s.headingHe}</h2>}
            <ArticleBody text={s.bodyHe} />
          </section>
        ))}
      </div>
      {(d.related_product_ids ?? []).length > 0 && <p className="mt-6 text-sm text-forest-500">בסוף המאמר יוצג בלוק "מוצרים מומלצים" עם {(d.related_product_ids ?? []).length} מוצרים.</p>}
    </article>
  );
}

function AdminArticles() {
  const { data, isLoading } = useArticles();
  const { create, update, remove } = useArticlesCrud();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const qc = useQueryClient();
  const [seeding, setSeeding] = useState(false);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [pasteText, setPasteText] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [aiTopic, setAiTopic] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const { products: allProducts } = useProducts({ includeHidden: true });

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

  const generate = async () => {
    if (!draft || aiTopic.trim().length < 3) return;
    setAiBusy(true);
    try {
      const targets = (draft.related_product_ids ?? []).map((id) => allProducts.find((p) => p.id === id)?.title).filter((x): x is string => !!x);
      const { data, error } = await fn.functions.invoke<{ title_he: string; title_en: string; slug: string; meta_description: string; excerpt_he: string; excerpt_en: string; tags: string; content_markdown: string; error?: string }>("generate-article", { body: { topic: aiTopic.trim(), language: "he", targetProducts: targets } });
      if (error || !data || data.error) throw new Error(data?.error ?? "מחולל המאמרים לא זמין (בדקו GEMINI_API_KEY ב-Supabase Secrets)");
      const r = pasteToSections(data.content_markdown);
      setSlugTouched(true);
      setDraft((d) => d ? {
        ...d,
        title_he: data.title_he, title: data.title_en, slug: data.slug || slugify(data.title_en),
        meta_description: data.meta_description, excerpt_he: data.excerpt_he, excerpt: data.excerpt_en,
        tags: data.tags.split(",").map((x) => x.trim()).filter(Boolean),
        content: r.sections.length ? r.sections : d.content,
        status: "draft",
      } : d);
      toast.success("נוצרה טיוטה. עברו עליה, ערכו ושמרו (לא פורסם)");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "היצירה נכשלה");
    } finally { setAiBusy(false); }
  };

  const applyPaste = (mode: "replace" | "append") => {
    const r = pasteToSections(pasteText);
    if (!r.sections.length) { toast.error("לא זוהה תוכן בטקסט שהודבק"); return; }
    setDraft((d) => d ? { ...d, title_he: d.title_he || r.title || "", content: mode === "replace" ? r.sections : [...d.content.filter((s) => s.headingHe || s.bodyHe), ...r.sections] } : d);
    setPasteText("");
    toast.success(`נוצרו ${r.sections.length} פסקאות`);
  };

  const save = async () => {
    if (!draft) return;
    const slug = (draft.slug ?? "").trim();
    if (slug && !isValidSlug(slug)) { toast.error("הסלאג חייב להיות באנגלית: אותיות קטנות, ספרות ומקפים"); return; }
    if (draft.status === "published" && !slug) { toast.error("למאמר מפורסם חובה סלאג באנגלית"); return; }
    if (slug && (data ?? []).some((a) => a.slug === slug && a.id !== draft.id)) { toast.error("הסלאג כבר בשימוש במאמר אחר"); return; }
    if ((draft.meta_description ?? "").length > 160) { toast.error("תיאור meta ארוך מ-160 תווים"); return; }
    try {
      draft.slug = slug || null;
      draft.updated_at = new Date().toISOString();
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
            <AddButton label="מאמר חדש" onClick={() => { setTab("edit"); setSlugTouched(false); setDraft(emptyArticle()); }} />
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
                        onEdit={() => { setTab("edit"); setSlugTouched(true); setDraft({ ...a, content: a.content ?? [] }); }}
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
          <div className="flex gap-2 mb-4" role="tablist">
            {([["edit", "עריכה"], ["preview", "תצוגה מקדימה"]] as const).map(([k, v]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`px-4 py-1.5 rounded-full text-sm border ${tab === k ? "bg-forest-700 text-cream-50 border-forest-700" : "bg-white text-forest-700 border-cream-300"}`}>{v}</button>
            ))}
          </div>
          {tab === "preview" && <Preview d={draft} />}
          <div className={tab === "preview" ? "hidden" : "space-y-4"}>
          <div className="rounded-2xl border border-forest-200 bg-white p-3 flex flex-wrap items-center gap-2" data-testid="ai-article-bar">
            <span className="flex items-center gap-1 font-semibold text-forest-800 text-sm"><Sparkles className="w-4 h-4" /> מחולל מאמרים (AI)</span>
            <input className="input-field flex-1 min-w-56" value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} placeholder="נושא, למשל: רתמה נגד משיכה לכלב גדול" aria-label="נושא המאמר" maxLength={200} />
            <button type="button" className="btn-primary text-sm" disabled={aiBusy || aiTopic.trim().length < 3} onClick={() => void generate()}>{aiBusy && <Loader2 className="w-4 h-4 animate-spin" />} צור מאמר</button>
            <p className="w-full text-xs text-forest-400">ממלא את כל השדות כטיוטה בלבד. יש לבדוק עובדות לפני פרסום. אם קישרתם מוצרים, הם יוזכרו כאפשרויות.</p>
          </div>
          <div className="rounded-2xl border border-terra-200 bg-cream-50 p-4 space-y-2">
            <div className="flex items-center gap-2 font-semibold text-forest-800"><Wand2 className="w-4 h-4" /> הדבקה חכמה (Paste &amp; Format)</div>
            <p className="text-xs text-forest-500">הדביקו Markdown או טקסט מעוצב: כותרות (#, ##), רשימות (- או 1.) וטבלאות (| a | b |) יהפכו לפסקאות מובנות.</p>
            <textarea dir="rtl" rows={5} className="input-field" value={pasteText} onChange={(e) => setPasteText(e.target.value)} placeholder="הדביקו כאן את הטקסט" />
            <div className="flex gap-2">
              <button type="button" className="btn-primary text-sm" disabled={!pasteText.trim()} onClick={() => applyPaste("replace")}>החלפת התוכן</button>
              <button type="button" className="btn-outline text-sm" disabled={!pasteText.trim()} onClick={() => applyPaste("append")}>הוספה לסוף</button>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="כותרת (עברית)">
              <input
                required
                className="input-field"
                value={draft.title_he}
                onChange={(e) => set("title_he", e.target.value)}
              />
            </Field>
            <Field label="סלאג (כתובת באנגלית)" hint="אותיות קטנות, ספרות ומקפים. נוצר אוטומטית מהכותרת האנגלית">
              <div className="flex gap-2">
                <input dir="ltr" className="input-field" value={draft.slug ?? ""} onChange={(e) => { setSlugTouched(true); set("slug", e.target.value.toLowerCase()); }} placeholder="best-no-pull-harness" />
                <button type="button" className="btn-outline text-sm shrink-0" onClick={() => { setSlugTouched(true); set("slug", slugify(draft.title) || slugify(draft.slug ?? "")); }}>יצירה</button>
              </div>
            </Field>
            <div className="md:col-span-2">
              <Field label={`תיאור meta לגוגל (${(draft.meta_description ?? "").length}/160)`}>
                <textarea rows={2} maxLength={160} className="input-field" value={draft.meta_description ?? ""} onChange={(e) => set("meta_description", e.target.value)} placeholder="אם ריק, ישמש התקציר" />
              </Field>
            </div>
            <Field label="תגיות" hint="מופרדות בפסיק">
              <input className="input-field" value={(draft.tags ?? []).join(", ")} onChange={(e) => set("tags", e.target.value.split(",").map((x) => x.trim()).filter(Boolean))} />
            </Field>
            <div className="md:col-span-2">
              <Field label="קשר מוצרים למאמר" hint="יוצגו בבלוק &quot;מוצרים מומלצים&quot; עם קישור לדף המוצר">
                <ProductPicker value={draft.related_product_ids ?? []} onChange={(ids) => set("related_product_ids", ids)} />
              </Field>
            </div>
            <Field label="כותרת (אנגלית)">
              <input
                className="input-field"
                dir="ltr"
                value={draft.title}
                onChange={(e) => { set("title", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }}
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

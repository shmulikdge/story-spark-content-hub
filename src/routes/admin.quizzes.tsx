import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import {
  useQuizzes,
  useQuizzesCrud,
  useQuizQuestionsCrud,
} from "@/hooks/useContent";
import type { QuizOption, QuizQuestionRecord, QuizRecord } from "@/lib/content";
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

export const Route = createFileRoute("/admin/quizzes")({
  component: AdminQuizzes,
});

type QuizDraft = Omit<QuizRecord, "id" | "quiz_questions"> & { id?: string };
type QuestionDraft = Omit<QuizQuestionRecord, "id"> & { id?: string };

function emptyQuiz(): QuizDraft {
  return {
    slug: "",
    title: "",
    title_he: "",
    description: "",
    description_he: "",
    status: "published",
    sort_order: 0,
  };
}

function AdminQuizzes() {
  const { data, isLoading } = useQuizzes();
  const quizCrud = useQuizzesCrud();
  const questionCrud = useQuizQuestionsCrud();
  const [quizDraft, setQuizDraft] = useState<QuizDraft | null>(null);
  const [questionDraft, setQuestionDraft] = useState<QuestionDraft | null>(null);
  const [deleteQuiz, setDeleteQuiz] = useState<string | null>(null);
  const [deleteQuestion, setDeleteQuestion] = useState<string | null>(null);

  const saveQuiz = async () => {
    if (!quizDraft) return;
    try {
      if (quizDraft.id) await quizCrud.update.mutateAsync(quizDraft as never);
      else await quizCrud.create.mutateAsync(quizDraft as never);
      toast.success("השאלון נשמר");
      setQuizDraft(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "השמירה נכשלה");
    }
  };

  const saveQuestion = async () => {
    if (!questionDraft) return;
    try {
      if (questionDraft.id) await questionCrud.update.mutateAsync(questionDraft as never);
      else await questionCrud.create.mutateAsync(questionDraft as never);
      toast.success("השאלה נשמרה");
      setQuestionDraft(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "השמירה נכשלה");
    }
  };

  const setOption = (i: number, patch: Partial<QuizOption>) =>
    setQuestionDraft((d) =>
      d ? { ...d, options: d.options.map((o, idx) => (idx === i ? { ...o, ...patch } : o)) } : d,
    );

  return (
    <div className="animate-fade-in">
      <AdminHeader
        title="ניהול שאלונים"
        subtitle="שאלוני התאמה, שאלות ואפשרויות תשובה"
        action={<AddButton label="שאלון חדש" onClick={() => setQuizDraft(emptyQuiz())} />}
      />

      {isLoading ? (
        <AdminCard>
          <LoadingState />
        </AdminCard>
      ) : !data?.length ? (
        <AdminCard>
          <EmptyState text="אין עדיין שאלונים." />
        </AdminCard>
      ) : (
        <div className="space-y-5">
          {data.map((quiz) => (
            <AdminCard key={quiz.id}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-semibold text-forest-800">
                      {quiz.title_he || quiz.title}
                    </h2>
                    <StatusBadge status={quiz.status} />
                  </div>
                  <p className="text-sm text-forest-500 mt-0.5">{quiz.description_he}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    className="btn-ghost text-sm"
                    onClick={() =>
                      setQuestionDraft({
                        quiz_id: quiz.id,
                        question: "",
                        question_he: "",
                        field_key: "",
                        options: [{ id: "", emoji: "", label: "", labelHe: "" }],
                        sort_order: quiz.quiz_questions?.length ?? 0,
                      })
                    }
                  >
                    <Plus className="w-4 h-4" />
                    שאלה
                  </button>
                  <RowActions
                    onEdit={() => {
                      const { quiz_questions: _q, ...rest } = quiz;
                      setQuizDraft(rest);
                    }}
                    onDelete={() => setDeleteQuiz(quiz.id)}
                  />
                </div>
              </div>

              <div className="divide-y divide-cream-200">
                {(quiz.quiz_questions ?? []).length === 0 && (
                  <EmptyState text="אין שאלות בשאלון הזה." />
                )}
                {(quiz.quiz_questions ?? []).map((q) => (
                  <div key={q.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <div>
                      <p className="font-medium text-forest-800">{q.question_he || q.question}</p>
                      <p className="text-xs text-forest-400 mt-0.5">
                        מפתח: {q.field_key} · {q.options?.length ?? 0} אפשרויות
                      </p>
                    </div>
                    <RowActions
                      onEdit={() => setQuestionDraft({ ...q, options: q.options ?? [] })}
                      onDelete={() => setDeleteQuestion(q.id)}
                    />
                  </div>
                ))}
              </div>
            </AdminCard>
          ))}
        </div>
      )}

      {quizDraft && (
        <AdminModal
          title={quizDraft.id ? "עריכת שאלון" : "שאלון חדש"}
          onClose={() => setQuizDraft(null)}
          onSubmit={saveQuiz}
          saving={quizCrud.create.isPending || quizCrud.update.isPending}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="כותרת (עברית)">
              <input
                required
                className="input-field"
                value={quizDraft.title_he}
                onChange={(e) => setQuizDraft({ ...quizDraft, title_he: e.target.value })}
              />
            </Field>
            <Field label="כותרת (אנגלית)">
              <input
                dir="ltr"
                className="input-field"
                value={quizDraft.title}
                onChange={(e) => setQuizDraft({ ...quizDraft, title: e.target.value })}
              />
            </Field>
            <Field label="תיאור (עברית)">
              <textarea
                rows={2}
                className="input-field"
                value={quizDraft.description_he}
                onChange={(e) => setQuizDraft({ ...quizDraft, description_he: e.target.value })}
              />
            </Field>
            <Field label="תיאור (אנגלית)">
              <textarea
                rows={2}
                dir="ltr"
                className="input-field"
                value={quizDraft.description}
                onChange={(e) => setQuizDraft({ ...quizDraft, description: e.target.value })}
              />
            </Field>
            <Field label="מזהה (slug)">
              <input
                dir="ltr"
                className="input-field"
                value={quizDraft.slug ?? ""}
                onChange={(e) => setQuizDraft({ ...quizDraft, slug: e.target.value })}
              />
            </Field>
            <Field label="סטטוס">
              <select
                className="input-field"
                value={quizDraft.status}
                onChange={(e) =>
                  setQuizDraft({ ...quizDraft, status: e.target.value as QuizRecord["status"] })
                }
              >
                <option value="published">מפורסם</option>
                <option value="draft">טיוטה</option>
              </select>
            </Field>
          </div>
        </AdminModal>
      )}

      {questionDraft && (
        <AdminModal
          wide
          title={questionDraft.id ? "עריכת שאלה" : "שאלה חדשה"}
          onClose={() => setQuestionDraft(null)}
          onSubmit={saveQuestion}
          saving={questionCrud.create.isPending || questionCrud.update.isPending}
        >
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="שאלה (עברית)">
              <input
                required
                className="input-field"
                value={questionDraft.question_he}
                onChange={(e) =>
                  setQuestionDraft({ ...questionDraft, question_he: e.target.value })
                }
              />
            </Field>
            <Field label="שאלה (אנגלית)">
              <input
                dir="ltr"
                className="input-field"
                value={questionDraft.question}
                onChange={(e) => setQuestionDraft({ ...questionDraft, question: e.target.value })}
              />
            </Field>
            <Field label="מפתח תשובה" hint="לדוגמה: pet, need, budget">
              <input
                dir="ltr"
                required
                className="input-field"
                value={questionDraft.field_key}
                onChange={(e) => setQuestionDraft({ ...questionDraft, field_key: e.target.value })}
              />
            </Field>
            <Field label="סדר תצוגה">
              <input
                type="number"
                className="input-field"
                value={questionDraft.sort_order}
                onChange={(e) =>
                  setQuestionDraft({ ...questionDraft, sort_order: Number(e.target.value) })
                }
              />
            </Field>
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-forest-700">אפשרויות תשובה</span>
              <button
                type="button"
                className="btn-ghost text-sm"
                onClick={() =>
                  setQuestionDraft({
                    ...questionDraft,
                    options: [...questionDraft.options, { id: "", emoji: "", label: "", labelHe: "" }],
                  })
                }
              >
                <Plus className="w-4 h-4" />
                אפשרות
              </button>
            </div>

            <div className="space-y-3">
              {questionDraft.options.map((opt, i) => (
                <div
                  key={i}
                  className="grid gap-2 md:grid-cols-[5rem_7rem_1fr_1fr_auto] items-center rounded-xl border border-cream-200 bg-cream-50 p-3"
                >
                  <input
                    className="input-field"
                    placeholder="אימוג'י"
                    value={opt.emoji}
                    onChange={(e) => setOption(i, { emoji: e.target.value })}
                  />
                  <input
                    dir="ltr"
                    className="input-field"
                    placeholder="id"
                    value={opt.id}
                    onChange={(e) => setOption(i, { id: e.target.value })}
                  />
                  <input
                    className="input-field"
                    placeholder="תווית (עברית)"
                    value={opt.labelHe}
                    onChange={(e) => setOption(i, { labelHe: e.target.value })}
                  />
                  <input
                    dir="ltr"
                    className="input-field"
                    placeholder="Label (English)"
                    value={opt.label}
                    onChange={(e) => setOption(i, { label: e.target.value })}
                  />
                  <button
                    type="button"
                    aria-label="מחיקת אפשרות"
                    className="p-2 rounded-lg text-error-600 hover:bg-error-50"
                    onClick={() =>
                      setQuestionDraft({
                        ...questionDraft,
                        options: questionDraft.options.filter((_, idx) => idx !== i),
                      })
                    }
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </AdminModal>
      )}

      {deleteQuiz && (
        <ConfirmDialog
          text="למחוק את השאלון וכל שאלותיו?"
          onCancel={() => setDeleteQuiz(null)}
          onConfirm={async () => {
            await quizCrud.remove.mutateAsync(deleteQuiz);
            toast.success("השאלון נמחק");
            setDeleteQuiz(null);
          }}
        />
      )}

      {deleteQuestion && (
        <ConfirmDialog
          text="למחוק את השאלה?"
          onCancel={() => setDeleteQuestion(null)}
          onConfirm={async () => {
            await questionCrud.remove.mutateAsync(deleteQuestion);
            toast.success("השאלה נמחקה");
            setDeleteQuestion(null);
          }}
        />
      )}
    </div>
  );
}

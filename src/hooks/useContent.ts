import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import type {
  ArticleRecord,
  QuizQuestionRecord,
  QuizRecord,
  ServiceRecord,
  VideoRecord,
} from "@/lib/content";

type Row = Record<string, unknown>;

async function selectAll(table: string, order = "sort_order", extra = "*") {
  const { data, error } = await supabase
    .from(table)
    .select(extra)
    .order(order, { ascending: true })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Row[];
}

function useList<T>(table: string, key: string, select = "*") {
  return useQuery({
    queryKey: [key],
    queryFn: async () => (await selectAll(table, "sort_order", select)) as T[],
  });
}

function useCrud(table: string, keys: string[]) {
  const qc = useQueryClient();
  const invalidate = () => keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));

  const create = useMutation({
    mutationFn: async (row: Row) => {
      const { data, error } = await supabase.from(table).insert(row).select("*").single();
      if (error) throw error;
      return data as Row;
    },
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: async ({ id, ...row }: Row & { id: string }) => {
      const { data, error } = await supabase
        .from(table)
        .update(row)
        .eq("id", id)
        .select("*")
        .single();
      if (error) throw error;
      return data as Row;
    },
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: invalidate,
  });

  return { create, update, remove };
}

/* ── Articles ─────────────────────────────────────────────── */
export function useArticles() {
  return useList<ArticleRecord>("articles", "articles");
}
export function useArticlesCrud() {
  return useCrud("articles", ["articles"]);
}

/* ── Academy videos ───────────────────────────────────────── */
export function useVideos() {
  return useList<VideoRecord>("videos", "videos");
}
export function useVideosCrud() {
  return useCrud("videos", ["videos"]);
}

/* ── Services ─────────────────────────────────────────────── */
export function useServices() {
  return useList<ServiceRecord>("services", "services");
}
export function useServicesCrud() {
  return useCrud("services", ["services"]);
}

/* ── Quizzes (with nested questions) ──────────────────────── */
export function useQuizzes() {
  return useQuery({
    queryKey: ["quizzes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("quizzes")
        .select("*, quiz_questions(*)")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      const rows = (data ?? []) as QuizRecord[];
      for (const quiz of rows) {
        quiz.quiz_questions = [...(quiz.quiz_questions ?? [])].sort(
          (a, b) => a.sort_order - b.sort_order,
        );
      }
      return rows;
    },
  });
}
export function useQuizzesCrud() {
  return useCrud("quizzes", ["quizzes"]);
}
export function useQuizQuestionsCrud() {
  return useCrud("quiz_questions", ["quizzes"]);
}

export type { ArticleRecord, VideoRecord, ServiceRecord, QuizRecord, QuizQuestionRecord };

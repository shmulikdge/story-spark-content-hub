import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { articles as staticArticles } from "@/data/articles";
import { videoCourses as staticVideos } from "@/data/videos";
import { parseLessons, slugify } from "@/lib/academy";
import { toYouTubeEmbed, type ArticleRecord, type VideoRecord } from "@/lib/content";
import type { Article, VideoCourse } from "@/types";

/**
 * תוכן ציבורי: מסד הנתונים הוא מקור האמת, כך שכל שמירה, עריכה או מחיקה בפאנל הניהול מופיעות מיד באתר.
 * אם המסד ריק (עדיין לא יובא תוכן) או לא זמין, האתר מציג את התוכן המובנה בקוד.
 * מפתחות השאילתות מתחילים ב-"articles" / "videos", ולכן פעולות הניהול מרעננות אותן אוטומטית.
 */

export function articleFromRow(row: ArticleRecord): Article {
  const id = row.slug || row.legacy_id || row.id;
  const base = staticArticles.find((a) => a.id === id);
  return {
    id,
    title: row.title || row.title_he,
    titleHe: row.title_he || row.title,
    excerpt: row.excerpt || row.excerpt_he || "",
    excerptHe: row.excerpt_he || row.excerpt || "",
    author: row.author || "",
    date: String(row.published_date ?? "").slice(0, 10),
    ...(row.updated_at ? { updatedAt: String(row.updated_at).slice(0, 10) } : {}),
    readTime: row.read_time || 5,
    category: row.category,
    image: row.image || base?.image || "",
    content: Array.isArray(row.content) ? row.content : [],
    // שדות שאינם בטבלה (כיסוי מאויר, נושא וקישורי חנות) נשמרים מהקוד כשיש מאמר מקביל
    ...(row.personal_tip ? { personalTip: row.personal_tip } : base?.personalTip ? { personalTip: base.personalTip } : {}),
    ...(row.image_alt ? { imageAlt: row.image_alt } : {}),
    ...(row.meta_description ? { metaDescription: row.meta_description } : {}),
    ...(row.tags?.length ? { tags: row.tags } : {}),
    ...(row.related_product_ids?.length ? { relatedProductIds: row.related_product_ids } : {}),
    // תמונה אמיתית שהמנהל הגדיר גוברת על הכיסוי המאויר של הקוד
    ...(base?.cover && !(row.image && row.image !== base.image) ? { cover: base.cover } : {}),
    ...(base?.topic ? { topic: base.topic } : {}),
    ...(base?.shopLinks ? { shopLinks: base.shopLinks } : {}),
  };
}

export function videoFromRow(row: VideoRecord): VideoCourse {
  const lessonList = parseLessons(row.lessons_data);
  return {
    id: row.legacy_id || row.id,
    slug: row.slug || slugify(row.legacy_id || "") || row.id,
    kind: (row.kind ?? (row.lessons > 1 ? "course" : "video")) === "course" ? "course" : "video",
    creatorName: row.creator_name || undefined,
    sourceUrl: row.source_url || undefined,
    lessonList,
    title: row.title || row.title_he,
    titleHe: row.title_he || row.title,
    description: row.description || row.description_he || "",
    descriptionHe: row.description_he || row.description || "",
    thumbnail: row.thumbnail,
    duration: row.duration || "",
    level: row.level,
    category: row.category as VideoCourse["category"],
    lessons: lessonList.length || row.lessons,
    embedUrl: toYouTubeEmbed(row.embed_url),
  };
}

export function usePublicArticles() {
  const query = useQuery({
    queryKey: ["articles", "public"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("articles")
        .select("*")
        .eq("status", "published")
        .order("sort_order", { ascending: true })
        .order("published_date", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ArticleRecord[];
    },
  });
  const fromDb = query.data?.length ? query.data.map(articleFromRow) : null;
  return { articles: fromDb ?? staticArticles, isLoading: query.isPending };
}

export function usePublicVideos() {
  const query = useQuery({
    queryKey: ["videos", "public"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("videos")
        .select("*")
        .eq("status", "published")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as VideoRecord[];
    },
  });
  const fromDb = query.data?.length ? query.data.map(videoFromRow) : null;
  return { videos: fromDb ?? staticVideos, isLoading: query.isPending };
}

/** ייבוא התוכן המובנה בקוד למסד, כדי שאפשר יהיה לערוך אותו בפאנל. מוסיף רק מה שעדיין חסר (לפי legacy_id). */
export async function seedArticlesFromCode(): Promise<number> {
  const { data, error } = await supabase.from("articles").select("legacy_id");
  if (error) throw error;
  const have = new Set((data as Array<{ legacy_id: string | null }>).map((r) => r.legacy_id));
  const rows = staticArticles
    .filter((a) => !have.has(a.id))
    .map((a, i) => ({
      legacy_id: a.id,
      title: a.title,
      title_he: a.titleHe,
      excerpt: a.excerpt,
      excerpt_he: a.excerptHe,
      author: a.author,
      published_date: a.date,
      read_time: a.readTime,
      category: a.category,
      image: a.image,
      content: a.content,
      status: "published",
      sort_order: (data as unknown[]).length + i,
    }));
  if (!rows.length) return 0;
  const { error: insertError } = await supabase.from("articles").insert(rows);
  if (insertError) throw insertError;
  return rows.length;
}

export async function seedVideosFromCode(): Promise<number> {
  const { data, error } = await supabase.from("videos").select("legacy_id");
  if (error) throw error;
  const have = new Set((data as Array<{ legacy_id: string | null }>).map((r) => r.legacy_id));
  const rows = staticVideos
    .filter((v) => !have.has(v.id))
    .map((v, i) => ({
      legacy_id: v.id,
      title: v.title,
      title_he: v.titleHe,
      description: v.description,
      description_he: v.descriptionHe,
      thumbnail: v.thumbnail,
      embed_url: v.embedUrl,
      duration: v.duration,
      level: v.level,
      category: v.category,
      lessons: v.lessons,
      status: "published",
      sort_order: (data as unknown[]).length + i,
    }));
  if (!rows.length) return 0;
  const { error: insertError } = await supabase.from("videos").insert(rows);
  if (insertError) throw insertError;
  return rows.length;
}

import { createFileRoute } from "@tanstack/react-router";
import { CoursePage } from "@/pages/CoursePage";
import { supabase } from "@/integrations/supabase/client";
import { videoFromRow } from "@/hooks/usePublicContent";
import { videoCourses } from "@/data/videos";
import { courseHead, type CourseSeo } from "@/lib/seo";
import type { VideoRecord } from "@/lib/content";
import type { VideoCourse } from "@/types";

const toSeo = (c: VideoCourse, uploadDate?: string): CourseSeo => ({
  slug: c.slug,
  title: c.titleHe || c.title,
  description: c.descriptionHe || c.description,
  thumbnail: c.thumbnail,
  kind: c.kind,
  creatorName: c.creatorName,
  embedUrl: c.embedUrl || undefined,
  uploadDate,
  lessonCount: c.lessonList.length || c.lessons,
});

export const Route = createFileRoute("/academy/$slug")({
  validateSearch: (raw: Record<string, unknown>): { lesson?: number } => {
    const n = Math.floor(Number(raw["lesson"]));
    return Number.isFinite(n) && n >= 1 && n <= 999 ? { lesson: n } : {};
  },
  // נטען בשרת כדי שכותרת, canonical ונתונים מובנים יהיו של הקורס עצמו (ממסד הנתונים, ואם אין מהקוד)
  loader: async ({ params }): Promise<CourseSeo | null> => {
    const slug = params.slug;
    if (/^[\w-]{1,80}$/.test(slug)) {
      try {
        const { data } = await supabase.from("videos").select("*").eq("status", "published").or(`slug.eq.${slug},legacy_id.eq.${slug}`).limit(1).maybeSingle();
        if (data) return toSeo(videoFromRow(data as unknown as VideoRecord), (data as { created_at?: string }).created_at);
      } catch { /* נופלים לתוכן המובנה */ }
    }
    const fallback = videoCourses.find((v) => v.slug === slug);
    return fallback ? toSeo(fallback) : null;
  },
  head: ({ loaderData }) => courseHead(loaderData),
  component: CoursePage,
});

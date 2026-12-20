import { youTubeId, youTubeThumbnail } from "@/lib/content";
import { isPlayable } from "@/lib/video";
import type { Lesson, VideoCourse } from "@/types";

export const watchUrl = (youtubeId: string) => `https://www.youtube.com/watch?v=${youtubeId}`;

export function slugify(input: string): string {
  return input.toLowerCase().trim().replace(/[^a-z0-9\u0590-\u05ff]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
}

/** מנקה ומסדר את שיעורי הקורס מהמסד (jsonb חופשי). שיעורים בלי מזהה יוטיוב תקין נשארים (כ"בקרוב") עם מזהה ריק. */
export function parseLessons(raw: unknown): Lesson[] {
  if (!Array.isArray(raw)) return [];
  const out: Lesson[] = [];
  raw.forEach((item, i) => {
    if (!item || typeof item !== "object") return;
    const r = item as Record<string, unknown>;
    const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
    const id = youTubeId(str(r["youtubeId"]) ?? "") ?? "";
    out.push({
      order: Number.isFinite(Number(r["order"])) && Number(r["order"]) > 0 ? Number(r["order"]) : i + 1,
      title: str(r["title"]) ?? `שיעור ${i + 1}`,
      youtubeId: id.length === 11 ? id : "",
      duration: str(r["duration"]),
      summary: str(r["summary"]),
      creatorName: str(r["creatorName"]),
      sourceUrl: str(r["sourceUrl"]),
    });
  });
  return out.sort((a, b) => a.order - b.order);
}

/** קרדיט ויוצר לשיעור: שיעור קודם, ואחריו הקורס. קישור המקור נגזר מהמזהה אם חסר. */
export function lessonAttribution(lesson: Lesson | undefined, course: Pick<VideoCourse, "creatorName" | "sourceUrl">) {
  const creatorName = lesson?.creatorName ?? course.creatorName;
  const sourceUrl = lesson?.sourceUrl ?? (lesson?.youtubeId ? watchUrl(lesson.youtubeId) : course.sourceUrl);
  return { creatorName, sourceUrl };
}

export const isLessonReady = (l: Lesson) => l.youtubeId.length === 11;

export type ContentStatus = "ready" | "soon";

export function contentStatus(v: VideoCourse): ContentStatus {
  if (v.kind === "course") return v.lessonList.some(isLessonReady) || isPlayable(v.embedUrl) ? "ready" : "soon";
  return isPlayable(v.embedUrl) ? "ready" : "soon";
}

export const lessonCount = (v: VideoCourse) => (v.lessonList.length || v.lessons || 0);

export function displayTitle(v: Pick<VideoCourse, "title" | "titleHe">, lang: string) {
  return (lang === "he" ? v.titleHe || v.title : v.title || v.titleHe).trim();
}
export function displayDescription(v: Pick<VideoCourse, "description" | "descriptionHe">, lang: string) {
  return (lang === "he" ? v.descriptionHe || v.description : v.description || v.descriptionHe).trim();
}

/** תמונה ממוזערת: מהשיעור הראשון הזמין / מהסרטון עצמו; אחרת התמונה השמורה. */
export function displayThumbnail(v: VideoCourse): string {
  const first = v.lessonList.find(isLessonReady);
  if (first) return youTubeThumbnail(first.youtubeId);
  return youTubeThumbnail(v.embedUrl) || v.thumbnail;
}

export type PetGroup = "all" | "dogs" | "cats" | "small";
export const PET_GROUPS: Array<{ id: PetGroup; label: string }> = [
  { id: "all", label: "הכל" },
  { id: "dogs", label: "כלבים" },
  { id: "cats", label: "חתולים" },
  { id: "small", label: "מכרסמים, ציפורים ודגים" },
];
export const petGroupOf = (category: string): Exclude<PetGroup, "all"> =>
  category === "dogs" ? "dogs" : category === "cats" ? "cats" : "small";

export const LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type Level = (typeof LEVELS)[number];
export const LEVEL_LABEL: Record<Level, string> = { beginner: "מתחילים", intermediate: "בינוני", advanced: "מתקדמים" };

export type AcademySort = "default" | "level" | "title";
export interface AcademyFilters {
  q?: string;
  pet?: PetGroup;
  level?: Level;
  status?: ContentStatus;
  kind?: "course" | "video";
  sort?: AcademySort;
}

const norm = (s: string) => s.toLowerCase().normalize("NFKC").trim();

export function filterAcademy(items: VideoCourse[], f: AcademyFilters, lang = "he"): VideoCourse[] {
  const q = norm(f.q ?? "");
  const out = items.filter((v) => {
    if (f.pet && f.pet !== "all" && petGroupOf(v.category) !== f.pet) return false;
    if (f.level && v.level !== f.level) return false;
    if (f.status && contentStatus(v) !== f.status) return false;
    if (f.kind && v.kind !== f.kind) return false;
    if (q && !norm(`${v.title} ${v.titleHe} ${v.description} ${v.descriptionHe} ${v.creatorName ?? ""}`).includes(q)) return false;
    return true;
  });
  if (f.sort === "level") out.sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level));
  if (f.sort === "title") out.sort((a, b) => displayTitle(a, lang).localeCompare(displayTitle(b, lang), lang));
  return out;
}

export const hasActiveAcademyFilters = (f: AcademyFilters) => !!(f.q?.trim() || (f.pet && f.pet !== "all") || f.level || f.status || f.kind || (f.sort && f.sort !== "default"));

/** ספירה לפי קבוצת חיה, בהתחשב בשאר המסננים (בלי מסנן החיה עצמו). */
export function petCounts(items: VideoCourse[], f: AcademyFilters, lang = "he") {
  const base = filterAcademy(items, { ...f, pet: undefined }, lang);
  return Object.fromEntries(PET_GROUPS.map((g) => [g.id, g.id === "all" ? base.length : base.filter((v) => petGroupOf(v.category) === g.id).length])) as Record<PetGroup, number>;
}

export function parseAcademySearch(raw: Record<string, unknown>): AcademyFilters {
  const one = <T extends string>(v: unknown, allowed: readonly T[]): T | undefined => allowed.find((a) => a === v);
  const q = typeof raw["q"] === "string" && raw["q"].trim() ? raw["q"].trim().slice(0, 80) : undefined;
  return {
    q,
    pet: one(raw["pet"], ["dogs", "cats", "small"] as const),
    level: one(raw["level"], LEVELS),
    status: one(raw["status"], ["ready", "soon"] as const),
    kind: one(raw["kind"], ["course", "video"] as const),
    sort: one(raw["sort"], ["level", "title"] as const),
  };
}

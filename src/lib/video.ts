import { youTubeId } from "@/lib/content";

export type VideoSource =
  | { kind: "youtube"; src: string; watchUrl: string }
  | { kind: "vimeo"; src: string }
  | { kind: "file"; src: string }
  | { kind: "none"; href?: string };

const isHttp = (u: URL) => u.protocol === "https:" || u.protocol === "http:";

/** מחליט איך לנגן קישור: YouTube / Vimeo / קובץ וידאו ישיר. כל השאר (או ריק) = אין נגן, עם קישור חיצוני אם הוא תקין. */
export function resolveVideo(input: string | null | undefined): VideoSource {
  const text = (input ?? "").trim();
  if (!text) return { kind: "none" };
  const id = youTubeId(text);
  // קישור לדומיין של יוטיוב עם מזהה לא תקין (למשל מזהה לדוגמה) לא נחשב סרטון, וגם לא מוצע כקישור חיצוני
  if (/(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/i.test(safeHost(text)) && !(id && id.length === 11)) return { kind: "none" };
  if (id && id.length === 11) return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`, watchUrl: `https://www.youtube.com/watch?v=${id}` };
  let url: URL;
  try {
    url = new URL(text);
  } catch {
    return { kind: "none" };
  }
  if (!isHttp(url)) return { kind: "none" };
  const host = url.hostname.replace(/^www\./, "");
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const vid = url.pathname.match(/(\d{6,})/)?.[1];
    if (vid) return { kind: "vimeo", src: `https://player.vimeo.com/video/${vid}?autoplay=1` };
  }
  if (/\.(mp4|webm|ogg)$/i.test(url.pathname)) return { kind: "file", src: url.toString() };
  return { kind: "none", href: url.toString() };
}

function safeHost(text: string): string {
  try {
    return new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** האם יש לסרטון נגן שאפשר להפעיל (קישור יוטיוב תקין / Vimeo / קובץ). */
export const isPlayable = (url: string | null | undefined) => resolveVideo(url).kind !== "none";

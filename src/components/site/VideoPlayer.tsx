import { youTubeId } from "@/lib/content";
import { watchUrl } from "@/lib/academy";
import { resolveVideo } from "@/lib/video";

interface Props {
  /** קישור יוטיוב / Vimeo / קובץ. אפשר במקומו לתת youtubeId. */
  url?: string | null;
  youtubeId?: string | null;
  title: string;
  lang?: string;
  creatorName?: string | null;
  /** אם חסר, נגזר אוטומטית מהמזהה. */
  sourceUrl?: string | null;
  className?: string;
}

const isHttp = (u?: string | null) => !!u && /^https?:\/\//i.test(u.trim());

/** נגן וידאו עם קרדיט אוטומטי: מסגרת 16:9, ומתחתיה שורת יוצר וקישור "צפו ב-YouTube". */
export function VideoPlayer({ url, youtubeId, title, lang = "he", creatorName, sourceUrl, className = "" }: Props) {
  const he = lang === "he";
  const input = url || (youtubeId ? watchUrl(youtubeId) : "");
  const v = resolveVideo(input);
  const id = v.kind === "youtube" ? youTubeId(input) : null;
  const source = isHttp(sourceUrl) ? sourceUrl!.trim() : id ? watchUrl(id) : v.kind === "none" ? v.href : undefined;
  const creator = creatorName?.trim();

  return (
    <div className={className}>
      <div className="relative aspect-video overflow-hidden rounded-xl bg-forest-950">
        {v.kind === "youtube" || v.kind === "vimeo" ? (
          <iframe
            src={v.src}
            title={title}
            className="h-full w-full"
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : v.kind === "file" ? (
          <video src={v.src} title={title} className="h-full w-full" controls autoPlay playsInline preload="metadata" />
        ) : (
          <div data-testid="video-fallback" role="status" className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-cream-100">
            <p className="font-semibold">{he ? "הסרטון אינו זמין כרגע" : "This video is not available right now"}</p>
            <p className="text-sm text-cream-300">{he ? "הסרטון יעלה בקרוב. אפשר לחזור לכאן בהמשך." : "This video is coming soon. Please check back later."}</p>
            {source && (
              <a href={source} target="_blank" rel="noopener noreferrer" className="btn-accent text-sm">
                {he ? "צפו ב-YouTube" : "Watch on YouTube"}
              </a>
            )}
          </div>
        )}
      </div>
      {(creator || (source && v.kind !== "none")) && (
        <div data-testid="video-attribution" className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm text-forest-500">
          <span>{creator ? `${he ? "יוצר" : "Creator"}: ${creator}` : ""}</span>
          {source && v.kind !== "none" && (
            <a href={source} target="_blank" rel="noopener noreferrer" className="font-semibold text-forest-700 underline">
              {he ? "צפו ב-YouTube" : "Watch on YouTube"}
            </a>
          )}
        </div>
      )}
    </div>
  );
}

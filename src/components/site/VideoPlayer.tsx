import { resolveVideo } from "@/lib/video";

/** נגן וידאו: iframe ל-YouTube/Vimeo, תגית video לקובץ ישיר, או הודעת גיבוי כשאין קישור תקין. */
export function VideoPlayer({ url, title, lang = "he" }: { url?: string | null; title: string; lang?: string }) {
  const v = resolveVideo(url);
  const he = lang === "he";
  if (v.kind === "youtube" || v.kind === "vimeo") {
    return (
      <iframe
        src={v.src}
        title={title}
        className="h-full w-full"
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }
  if (v.kind === "file") {
    return <video src={v.src} title={title} className="h-full w-full" controls autoPlay playsInline preload="metadata" />;
  }
  return (
    <div data-testid="video-fallback" role="status" className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center text-cream-100">
      <p className="font-semibold">{he ? "הסרטון אינו זמין כרגע" : "This video is not available right now"}</p>
      <p className="text-sm text-cream-300">{he ? "לא הוגדר קישור תקין לנגינה. נסו שוב מאוחר יותר." : "No valid playback link is set. Please try again later."}</p>
      {v.href && (
        <a href={v.href} target="_blank" rel="noopener noreferrer" className="btn-accent text-sm">
          {he ? "פתיחה בחלון חדש" : "Open in a new tab"}
        </a>
      )}
    </div>
  );
}

/** קישור גיבוי מתחת לנגן: אם ההטמעה נכשלת (למשל שגיאה 153 של YouTube), אפשר לצפות ישירות ביוטיוב. */
export function VideoWatchLink({ url, lang = "he" }: { url?: string | null; lang?: string }) {
  const v = resolveVideo(url);
  if (v.kind !== "youtube") return null;
  return (
    <p className="mt-2 text-sm text-forest-500">
      {lang === "he" ? "הסרטון לא נטען? " : "Video not loading? "}
      <a href={v.watchUrl} target="_blank" rel="noopener" className="font-semibold text-forest-700 underline">
        {lang === "he" ? "צפו ב-YouTube" : "Watch on YouTube"}
      </a>
    </p>
  );
}

import { useRef, useState } from "react";
import { Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { safeHttpsUrl } from "@/lib/format";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** בודק קובץ תמונה לפני העלאה. מחזיר הודעת שגיאה או null. */
export function validateImageFile(f: { type: string; size: number }): string | null {
  if (!TYPES[f.type]) return "אפשר להעלות JPG, PNG, WebP או AVIF בלבד";
  if (f.size > MAX_IMAGE_BYTES) return "התמונה גדולה מדי (עד 5MB)";
  return null;
}

/** העלאת תמונה ל-Supabase Storage (דלי site-images) או הדבקת כתובת. מחזיר כתובת ציבורית דרך onChange. */
export function ImageUploader({ value, onChange, folder, alt, onAltChange }: { value: string; onChange: (url: string) => void; folder: "articles" | "products"; alt?: string; onAltChange?: (alt: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    const problem = validateImageFile(file);
    if (problem) return void toast.error(problem);
    setBusy(true);
    try {
      const path = `${folder}/${crypto.randomUUID()}.${TYPES[file.type]}`;
      const { error } = await supabase.storage.from("site-images").upload(path, file, { contentType: file.type, cacheControl: "31536000", upsert: false });
      if (error) throw new Error(error.message);
      onChange(supabase.storage.from("site-images").getPublicUrl(path).data.publicUrl);
      toast.success("התמונה הועלתה");
    } catch (e) {
      toast.error(e instanceof Error ? `ההעלאה נכשלה: ${e.message}` : "ההעלאה נכשלה");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-3 items-start">
        {value && safeHttpsUrl(value) ? <img src={value} alt={alt || ""} className="w-28 h-16 rounded-lg object-cover border border-cream-200" /> : <div className="w-28 h-16 rounded-lg bg-cream-100 border border-dashed border-cream-300" aria-hidden />}
        <div className="flex-1 space-y-2">
          <input dir="ltr" className="input-field" value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://... או העלאה מהמחשב" aria-label="כתובת תמונה" />
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className="btn-outline text-sm">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload size={16} aria-hidden />} העלאת תמונה
          </button>
          <input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
      </div>
      {onAltChange && (
        <input className="input-field" value={alt ?? ""} maxLength={160} onChange={(e) => onAltChange(e.target.value)} placeholder="טקסט חלופי בעברית: מה רואים בתמונה" aria-label="טקסט חלופי לתמונה" />
      )}
    </div>
  );
}

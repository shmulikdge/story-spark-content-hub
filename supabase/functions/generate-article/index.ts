// מחולל מאמרים ב-Gemini (GEMINI_API_KEY ב-Supabase Secrets). מנהל בלבד. הפלט הוא טיוטה לעריכה, לא מתפרסם אוטומטית.
import { createArticleHandler } from "./handler.ts";
import { isAdmin } from "./auth.ts";

Deno.serve(createArticleHandler({ env: (n) => Deno.env.get(n), isAdmin }));

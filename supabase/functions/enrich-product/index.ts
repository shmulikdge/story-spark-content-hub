// העשרת מוצר ב-Gemini: כותרת עברית, קטגוריה, מפרט, יתרונות/חסרונות, שאלות נפוצות ו-facets. מנהל בלבד.
import { createEnrichHandler } from "./handler.ts";
import { isAdmin } from "./auth.ts";

Deno.serve(createEnrichHandler({ env: (n) => Deno.env.get(n), isAdmin }));

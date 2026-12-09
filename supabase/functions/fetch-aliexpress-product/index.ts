// Existing Edge Function: signed provider calls stay exclusively server-side.
import { createClient } from "npm:@supabase/supabase-js@2";
import { createHandler } from "./handler.ts";
import { analyzeProductImage } from "./attribute-ai.ts";

Deno.serve(createHandler({
  env: (name) => Deno.env.get(name),
  analyzeImage: analyzeProductImage,
  // לקוח בהרשאות המנהל המחובר: מדיניות ה-RLS של products היא שמגבילה כתיבה למנהלים בלבד.
  db: (authorization) => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  }),
  isAdmin: async (authorization) => {
    const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) throw new Error("UNAUTHORIZED");
    const { data: admin, error: roleError } = await client.rpc("is_admin");
    return !roleError && admin === true;
  },
}));

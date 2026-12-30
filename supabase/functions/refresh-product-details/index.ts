// רענון תמונות גלריה ופרטי מוצר מ-AliExpress (מנהל בלבד).
import { createClient } from "npm:@supabase/supabase-js@2";
import { createRefreshHandler } from "./handler.ts";
import { isAdmin } from "./auth.ts";

Deno.serve(createRefreshHandler({
  env: (n) => Deno.env.get(n),
  isAdmin,
  db: (authorization) => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  }),
}));

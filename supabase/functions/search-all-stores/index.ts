// חיפוש מאוחד בכל חנויות השותפים המוגדרות. מנהל בלבד. חנות בלי סודות מחזירה not_configured ולא מכשילה את הבקשה.
import { createClient } from "npm:@supabase/supabase-js@2";
import { SEARCH_ADAPTERS } from "../_shared/adapters/index.ts";
import { createSearchHandler } from "./handler.ts";

Deno.serve(createSearchHandler({
  env: (n) => Deno.env.get(n),
  adapters: SEARCH_ADAPTERS,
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

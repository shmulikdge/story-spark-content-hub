import { createClient } from "npm:@supabase/supabase-js@2";
import { createAdminLoginHandler } from "./handler.ts";

const service = () => createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

Deno.serve(createAdminLoginHandler({
  env: (name) => Deno.env.get(name),
  issueSession: async (username) => {
    const admin = service();
    // כתובת הדוא"ל של חשבון המנהל. אפשר להגדיר ADMIN_EMAIL; אחרת נגזרת משם המשתמש.
    const email = (Deno.env.get("ADMIN_EMAIL") || `${username.toLowerCase()}@admin.petboutique.local`).toLowerCase();
    let link = await admin.auth.admin.generateLink({ type: "magiclink", email });
    if (link.error || !link.data?.user) {
      const created = await admin.auth.admin.createUser({ email, email_confirm: true });
      if (created.error) throw created.error;
      link = await admin.auth.admin.generateLink({ type: "magiclink", email });
    }
    if (link.error || !link.data?.user || !link.data.properties?.hashed_token) throw new Error("LINK_FAILED");
    const { error } = await admin.from("user_roles").upsert({ user_id: link.data.user.id, role: "admin" }, { onConflict: "user_id,role", ignoreDuplicates: true });
    if (error) throw error;
    return { tokenHash: link.data.properties.hashed_token };
  },
}));

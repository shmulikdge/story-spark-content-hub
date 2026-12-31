import { createClient } from "npm:@supabase/supabase-js@2";
import { createAdminLoginHandler, type Challenge } from "./handler.ts";

const url = () => Deno.env.get("SUPABASE_URL")!;
const service = () => createClient(url(), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const anon = () => createClient(url(), Deno.env.get("SUPABASE_ANON_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });

const toChallenge = (r: { id: string; created_at: string; expires_at: string; attempts: number; consumed: boolean; resend_count: number }): Challenge => ({
  id: r.id, createdAt: Date.parse(r.created_at), expiresAt: Date.parse(r.expires_at), attempts: r.attempts, consumed: r.consumed, resendCount: r.resend_count,
});

/** session_id מתוך ה-JWT (נדרש כדי לקשור את אימות הדו-שלבי לסשן הספציפי). */
function sessionIdOf(jwt: string): string | null {
  try {
    const payload = JSON.parse(atob(jwt.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/")));
    return typeof payload.session_id === "string" ? payload.session_id : null;
  } catch { return null; }
}

Deno.serve(createAdminLoginHandler({
  env: (name) => Deno.env.get(name),
  store: {
    async failuresSince(ip, since) {
      let q = service().from("admin_auth_failures").select("id", { count: "exact", head: true }).gte("at", new Date(since).toISOString());
      if (ip) q = q.eq("ip", ip);
      const { count, error } = await q;
      if (error) throw error;
      return count ?? 0;
    },
    async recordFailure(ip) {
      const db = service();
      await db.from("admin_auth_failures").insert({ ip });
      await db.from("admin_auth_failures").delete().lt("at", new Date(Date.now() - 24 * 3600_000).toISOString());
    },
    async createChallenge(ip, resendCount, expiresAt) {
      const { data, error } = await service().from("admin_challenges").insert({ ip, resend_count: resendCount, expires_at: new Date(expiresAt).toISOString() }).select().single();
      if (error) throw error;
      return toChallenge(data);
    },
    async getChallenge(id) {
      const { data, error } = await service().from("admin_challenges").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data ? toChallenge(data) : null;
    },
    async bumpAttempts(id) {
      const { data, error } = await service().rpc("admin_bump_attempts", { _id: id });
      if (error) throw error;
      return Number(data);
    },
    async close(id) {
      await service().from("admin_challenges").update({ consumed: true }).eq("id", id);
    },
  },
  async ensureAdminUser(email) {
    const db = service();
    let userId: string | undefined;
    const created = await db.auth.admin.createUser({ email, email_confirm: true });
    if (created.data?.user) userId = created.data.user.id;
    else {
      const list = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
      userId = list.data?.users.find((u) => u.email?.toLowerCase() === email)?.id;
    }
    if (!userId) throw new Error("USER_NOT_FOUND");
    const { error } = await db.from("user_roles").upsert({ user_id: userId, role: "admin" }, { onConflict: "user_id,role", ignoreDuplicates: true });
    if (error) throw error;
  },
  async sendCode(email) {
    const { error } = await anon().auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
    if (!error) return "sent";
    return error.status === 429 || /seconds|rate/i.test(error.message) ? "rate_limited" : "failed";
  },
  async verifyCode(email, code) {
    const { data, error } = await anon().auth.verifyOtp({ email, token: code, type: "email" });
    if (error || !data.session || !data.user) return { ok: false, reason: /expired/i.test(error?.message ?? "") ? "expired" : "invalid" };
    const sessionId = sessionIdOf(data.session.access_token);
    if (!sessionId) return { ok: false, reason: "invalid" };
    return { ok: true, accessToken: data.session.access_token, refreshToken: data.session.refresh_token, userId: data.user.id, sessionId };
  },
  async recordSession(userId, sessionId, expiresAt) {
    const db = service();
    await db.from("admin_sessions").delete().lt("expires_at", new Date().toISOString());
    const { error } = await db.from("admin_sessions").upsert({ session_id: sessionId, user_id: userId, expires_at: new Date(expiresAt).toISOString() });
    if (error) throw error;
  },
}));

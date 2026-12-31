// כניסת מנהל בשני שלבים. שלב 1: שם משתמש וסיסמה נבדקים בשרת מול הסודות ADMIN_USERNAME/ADMIN_PASSWORD, ונשלח קוד בן 6 ספרות
// לדוא"ל המנהל (ADMIN_EMAIL) דרך Supabase Auth. שלב 2: הקוד מאומת בשרת (עד 5 ניסיונות לכל קוד). רק אז נרשמת סשן מנהל
// (admin_sessions), ו-is_admin() דורשת אותה כשהאכיפה פעילה. קודים וסיסמאות לא נרשמים ביומן ולא מוחזרים ללקוח.

export interface Challenge { id: string; createdAt: number; expiresAt: number; attempts: number; consumed: boolean; resendCount: number }
export type VerifyResult =
  | { ok: true; accessToken: string; refreshToken: string; userId: string; sessionId: string }
  | { ok: false; reason: "invalid" | "expired" };

export interface AdminLoginDeps {
  env: (name: string) => string | undefined;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  store: {
    failuresSince(ip: string | null, since: number): Promise<number>;
    recordFailure(ip: string): Promise<void>;
    createChallenge(ip: string, resendCount: number, expiresAt: number): Promise<Challenge>;
    getChallenge(id: string): Promise<Challenge | null>;
    bumpAttempts(id: string): Promise<number>;
    close(id: string): Promise<void>;
  };
  ensureAdminUser(email: string): Promise<void>;
  sendCode(email: string): Promise<"sent" | "rate_limited" | "failed">;
  verifyCode(email: string, code: string): Promise<VerifyResult>;
  recordSession(userId: string, sessionId: string, expiresAt: number): Promise<void>;
}

export const MAX_FAILS_PER_IP = 5;
export const MAX_FAILS_GLOBAL = 20;
export const WINDOW_MS = 10 * 60 * 1000;
export const CODE_TTL_MS = 10 * 60 * 1000;
export const RESEND_COOLDOWN_MS = 60 * 1000;
export const MAX_CODE_ATTEMPTS = 5;
export const MAX_RESENDS = 5;
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const FAIL_DELAY_MS = 400;

const encoder = new TextEncoder();
async function digest(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(text)));
}
/** השוואה בזמן קבוע (על גבי גיבוב, כך שגם האורך לא נחשף). */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([digest(a), digest(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i]! ^ y[i]!;
  return diff === 0;
}

/** "a***@gmail.com" */
export function maskEmail(email: string): string {
  const [u = "", d = ""] = email.split("@");
  return `${u.slice(0, 1)}***@${d}`;
}

const UUID = /^[0-9a-f-]{36}$/i;

export function createAdminLoginHandler(deps: AdminLoginDeps) {
  const now = deps.now ?? Date.now;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));

  const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  const reply = (status: number, body: unknown) =>
    new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" },
    });

  const challengeReply = (c: Challenge, email: string) => reply(200, {
    challengeId: c.id, emailHint: maskEmail(email), expiresIn: Math.round((c.expiresAt - now()) / 1000), resendAfter: RESEND_COOLDOWN_MS / 1000,
  });

  async function issueChallenge(ip: string, email: string, resendCount: number): Promise<Response> {
    await deps.ensureAdminUser(email);
    const sent = await deps.sendCode(email);
    if (sent === "rate_limited") return reply(429, { error: "אפשר לבקש קוד חדש רק אחרי דקה", code: "RESEND_TOO_SOON", retryAfter: 60 });
    if (sent === "failed") return reply(502, { error: "שליחת הקוד נכשלה. בדקו את הגדרות הדוא\"ל ב-Supabase ונסו שוב", code: "SEND_FAILED" });
    const c = await deps.store.createChallenge(ip, resendCount, now() + CODE_TTL_MS);
    return challengeReply(c, email);
  }

  const handle = async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") return reply(204, null);
    if (req.method !== "POST") return reply(405, { error: "Method not allowed" });

    const expectedUser = deps.env("ADMIN_USERNAME");
    const expectedPass = deps.env("ADMIN_PASSWORD");
    const adminEmail = deps.env("ADMIN_EMAIL")?.trim().toLowerCase();
    if (!expectedUser || !expectedPass) return reply(503, { error: "כניסת המנהל עדיין לא הוגדרה בשרת", code: "NOT_CONFIGURED" });
    if (!adminEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(adminEmail)) return reply(503, { error: "חסר ADMIN_EMAIL (דוא\"ל אמיתי של המנהל) ב-Supabase Secrets. נדרש לשליחת קוד האימות", code: "EMAIL_NOT_CONFIGURED" });

    let body: Record<string, unknown>;
    try { body = (await req.json()) as Record<string, unknown>; } catch { return reply(400, { error: "בקשה לא תקינה" }); }
    const action = body["action"] === "verify" || body["action"] === "resend" ? body["action"] : "login";
    const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0]!.trim().slice(0, 64);
    const since = now() - WINDOW_MS;

    // הגבלת קצב: לפי כתובת, וגם כוללת (חשבון מנהל יחיד) נגד ניחוש מבוזר.
    if ((await deps.store.failuresSince(ip, since)) >= MAX_FAILS_PER_IP || (await deps.store.failuresSince(null, since)) >= MAX_FAILS_GLOBAL) {
      return reply(429, { error: "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות", code: "RATE_LIMITED" });
    }

    if (action === "login") {
      const username = typeof body["username"] === "string" ? body["username"].trim() : "";
      const password = typeof body["password"] === "string" ? body["password"] : "";
      if (!username || !password || username.length > 100 || password.length > 200) return reply(400, { error: "נא להזין שם משתמש וסיסמה" });
      const ok = (await safeEqual(username, expectedUser)) && (await safeEqual(password, expectedPass));
      if (!ok) {
        await deps.store.recordFailure(ip);
        await sleep(FAIL_DELAY_MS);
        return reply(401, { error: "שם משתמש או סיסמה שגויים" });
      }
      return issueChallenge(ip, adminEmail, 0);
    }

    const id = typeof body["challengeId"] === "string" && UUID.test(body["challengeId"]) ? body["challengeId"] : "";
    const challenge = id ? await deps.store.getChallenge(id) : null;
    if (!challenge || challenge.consumed) return reply(410, { error: "פג תוקף הכניסה. התחברו מחדש", code: "CHALLENGE_GONE" });

    if (action === "resend") {
      if (challenge.resendCount >= MAX_RESENDS) return reply(429, { error: "בוצעו יותר מדי בקשות לקוד חדש. התחברו מחדש בעוד כמה דקות", code: "RESEND_LIMIT" });
      const wait = challenge.createdAt + RESEND_COOLDOWN_MS - now();
      if (wait > 0) return reply(429, { error: "אפשר לבקש קוד חדש רק אחרי דקה", code: "RESEND_TOO_SOON", retryAfter: Math.ceil(wait / 1000) });
      const res = await issueChallenge(ip, adminEmail, challenge.resendCount + 1);
      if (res.status === 200) await deps.store.close(challenge.id); // הקוד הישן והאתגר הישן כבר לא תקפים
      return res;
    }

    // verify
    if (challenge.expiresAt <= now()) return reply(410, { error: "הקוד פג תוקף. בקשו קוד חדש", code: "CODE_EXPIRED" });
    if (challenge.attempts >= MAX_CODE_ATTEMPTS) return reply(429, { error: "נוצלו 5 ניסיונות לקוד הזה. בקשו קוד חדש", code: "CHALLENGE_LOCKED" });
    const code = typeof body["code"] === "string" ? body["code"].replace(/\s+/g, "") : "";
    if (!/^\d{6}$/.test(code)) return reply(400, { error: "הקוד הוא 6 ספרות", code: "CODE_FORMAT" });

    const attempts = await deps.store.bumpAttempts(challenge.id); // אטומי: בקשות מקבילות לא עוקפות את המגבלה
    if (attempts > MAX_CODE_ATTEMPTS) return reply(429, { error: "נוצלו 5 ניסיונות לקוד הזה. בקשו קוד חדש", code: "CHALLENGE_LOCKED" });
    const result = await deps.verifyCode(adminEmail, code);
    if (!result.ok) {
      await deps.store.recordFailure(ip);
      await sleep(FAIL_DELAY_MS);
      if (result.reason === "expired") return reply(410, { error: "הקוד פג תוקף. בקשו קוד חדש", code: "CODE_EXPIRED" });
      const left = Math.max(0, MAX_CODE_ATTEMPTS - attempts);
      return left === 0
        ? reply(429, { error: "נוצלו 5 ניסיונות לקוד הזה. בקשו קוד חדש", code: "CHALLENGE_LOCKED" })
        : reply(401, { error: `הקוד שגוי. נותרו ${left} ניסיונות`, code: "CODE_INVALID", attemptsLeft: left });
    }
    await deps.store.close(challenge.id);
    await deps.recordSession(result.userId, result.sessionId, now() + SESSION_TTL_MS);
    return reply(200, { accessToken: result.accessToken, refreshToken: result.refreshToken });
  };

  return async (req: Request): Promise<Response> => {
    try {
      return await handle(req);
    } catch (e) {
      console.error("admin-login failed", e instanceof Error ? e.name : "Unknown");
      return reply(500, { error: "הכניסה נכשלה. נסו שוב" });
    }
  };
}

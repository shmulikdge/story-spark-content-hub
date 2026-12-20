// כניסת מנהל עם שם משתמש וסיסמה שנבדקים בשרת בלבד מול סודות הסביבה ADMIN_USERNAME ו-ADMIN_PASSWORD.
// אחרי אימות מוצלח השרת מנפיק אסימון חד-פעמי לחשבון המנהל ב-Supabase Auth, כך שכל מדיניות ה-RLS
// (הרשאות כתיבה למנהלים בלבד) ממשיכה לחול בדיוק כמו קודם. הסיסמה לא נשמרת בקוד ולא נשלחת ללקוח.

export interface AdminLoginDeps {
  env: (name: string) => string | undefined;
  /** יוצר/מאתר את חשבון המנהל, מבטיח לו תפקיד admin ומחזיר אסימון כניסה חד-פעמי. */
  issueSession: (username: string) => Promise<{ tokenHash: string }>;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

const MAX_FAILS = 5;
const WINDOW_MS = 10 * 60 * 1000;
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

export function createAdminLoginHandler(deps: AdminLoginDeps) {
  const now = deps.now ?? Date.now;
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const fails = new Map<string, number[]>();

  const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  // 204 חייב להישלח בלי גוף (אחרת Response זורק שגיאה והתשובה חוזרת בלי כותרות CORS). שגיאות כוללות תמיד CORS.
  const reply = (status: number, body: unknown) =>
    new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" },
    });

  const handle = async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") return reply(204, null);
    if (req.method !== "POST") return reply(405, { error: "Method not allowed" });

    const expectedUser = deps.env("ADMIN_USERNAME");
    const expectedPass = deps.env("ADMIN_PASSWORD");
    if (!expectedUser || !expectedPass) return reply(503, { error: "כניסת המנהל עדיין לא הוגדרה בשרת", code: "NOT_CONFIGURED" });

    let body: Record<string, unknown>;
    try { body = (await req.json()) as Record<string, unknown>; } catch { return reply(400, { error: "בקשה לא תקינה" }); }
    const username = typeof body["username"] === "string" ? body["username"].trim() : "";
    const password = typeof body["password"] === "string" ? body["password"] : "";
    if (!username || !password || username.length > 100 || password.length > 200) return reply(400, { error: "נא להזין שם משתמש וסיסמה" });

    const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0]!.trim();
    const recent = (fails.get(ip) ?? []).filter((t) => now() - t < WINDOW_MS);
    if (recent.length >= MAX_FAILS) return reply(429, { error: "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות" });

    const ok = (await safeEqual(username, expectedUser)) && (await safeEqual(password, expectedPass));
    if (!ok) {
      recent.push(now());
      fails.set(ip, recent);
      await sleep(FAIL_DELAY_MS);
      return reply(401, { error: "שם משתמש או סיסמה שגויים" });
    }
    fails.delete(ip);
    try {
      const { tokenHash } = await deps.issueSession(expectedUser);
      return reply(200, { tokenHash });
    } catch (error) {
      console.error("admin-login failed to issue session", error instanceof Error ? error.name : "Unknown");
      return reply(500, { error: "הכניסה נכשלה. נסו שוב" });
    }
  };

  return async (req: Request): Promise<Response> => {
    try {
      return await handle(req);
    } catch {
      return reply(500, { error: "הכניסה נכשלה. נסו שוב" });
    }
  };
}

import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { LogIn, Loader2, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { LoginError, resendCode, startLogin, verifyCode, type Challenge } from "@/lib/adminLoginClient";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "כניסה לניהול — Our Pet Path" },
      { name: "description", content: "התחברות לפאנל הניהול של Our Pet Path." },
      { property: "og:title", content: "כניסה לניהול — Our Pet Path" },
      { property: "og:description", content: "התחברות לפאנל הניהול של Our Pet Path." },
      { name: "robots", content: "noindex" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: typeof search["redirect"] === "string" ? (search["redirect"] as string) : "/admin",
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { redirect } = useSearch({ from: "/auth" });
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);

  const safeRedirect = redirect.startsWith("/") ? redirect : "/admin";

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);
  useEffect(() => { if (challenge) codeRef.current?.focus(); }, [challenge]);

  const fail = (e: unknown) => {
    const msg = e instanceof Error ? e.message : "אירעה שגיאה";
    setError(msg);
    if (e instanceof LoginError) {
      if (e.code === "RESEND_TOO_SOON" && e.retryAfter) setCooldown(e.retryAfter);
      if (e.code === "CHALLENGE_GONE") { setChallenge(null); setCode(""); }
      if (e.code === "CODE_INVALID" || e.code === "CODE_EXPIRED" || e.code === "CHALLENGE_LOCKED") setCode("");
    }
  };
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setError("");
    try { await fn(); } catch (e) { fail(e); } finally { setBusy(false); }
  };

  // שלב 1: סיסמה נבדקת בשרת ונשלח קוד בן 6 ספרות לדוא"ל המנהל.
  const submitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const c = await startLogin(username, password);
      setPassword(""); setCode(""); setChallenge(c); setCooldown(c.resendAfter);
    });
  };

  // שלב 2: הקוד מאומת בשרת. רק אחרי הצלחה מתקבל סשן מנהל.
  const submitCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    void run(async () => {
      const r = await verifyCode(challenge.challengeId, code);
      const { error: sessionError } = await supabase.auth.setSession({ access_token: r.accessToken, refresh_token: r.refreshToken });
      if (sessionError) throw sessionError;
      toast.success("התחברת בהצלחה");
      void navigate({ to: safeRedirect });
    });
  };

  const resend = () => challenge && void run(async () => {
    const c = await resendCode(challenge.challengeId);
    setCode(""); setChallenge(c); setCooldown(c.resendAfter);
    toast.success("נשלח קוד חדש");
  });

  return (
    <div dir="rtl" className="min-h-screen flex items-center justify-center px-4 py-16 bg-gradient-to-b from-cream-100 to-cream-50">
      <div className="w-full max-w-md glass-card rounded-3xl p-8">
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-forest-600 text-cream-50 flex items-center justify-center mx-auto mb-4">
            {challenge ? <ShieldCheck className="w-7 h-7" /> : <LogIn className="w-7 h-7" />}
          </div>
          <h1 className="font-display text-2xl font-semibold text-forest-800">{challenge ? "אימות בשני שלבים" : "כניסה לפאנל הניהול"}</h1>
          <p className="text-sm text-forest-500 mt-1">
            {challenge ? `שלחנו קוד בן 6 ספרות אל ${challenge.emailHint}` : "גישה מאובטחת לניהול תוכן האתר"}
          </p>
        </div>

        {!challenge ? (
          <form onSubmit={submitPassword} className="space-y-4">
            <div>
              <label htmlFor="admin-username" className="block text-sm font-semibold text-forest-700 mb-1">שם משתמש</label>
              <input id="admin-username" type="text" required autoComplete="username" autoCapitalize="none" value={username} onChange={(e) => setUsername(e.target.value)} className="input-field" />
            </div>
            <div>
              <label htmlFor="admin-password" className="block text-sm font-semibold text-forest-700 mb-1">סיסמה</label>
              <input id="admin-password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="input-field" />
            </div>
            {error && <p role="alert" className="text-sm text-error-600">{error}</p>}
            <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              המשך
            </button>
          </form>
        ) : (
          <form onSubmit={submitCode} className="space-y-4">
            <div>
              <label htmlFor="admin-code" className="block text-sm font-semibold text-forest-700 mb-1">קוד אימות</label>
              <input
                id="admin-code" ref={codeRef} dir="ltr" inputMode="numeric" pattern="\d{6}" maxLength={6} required
                autoComplete="one-time-code" value={code} aria-describedby="code-help"
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className="input-field text-center text-2xl tracking-[0.5em] font-mono"
              />
              <p id="code-help" className="text-xs text-forest-500 mt-1">הקוד תקף ל-10 דקות. עד 5 ניסיונות לכל קוד.</p>
            </div>
            {error && <p role="alert" className="text-sm text-error-600">{error}</p>}
            <button type="submit" disabled={busy || code.length !== 6} className="btn-primary w-full disabled:opacity-60">
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}
              אימות וכניסה
            </button>
            <div className="flex items-center justify-between text-sm">
              <button type="button" onClick={resend} disabled={busy || cooldown > 0} className="underline text-forest-700 disabled:opacity-50 disabled:no-underline">
                {cooldown > 0 ? `שליחת קוד חדש (${cooldown} שנ')` : "שליחת קוד חדש"}
              </button>
              <button type="button" onClick={() => { setChallenge(null); setCode(""); setError(""); }} className="text-forest-500 underline">חזרה</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

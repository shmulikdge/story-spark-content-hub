import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { LogIn, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "כניסה לניהול — פטבוטיק" },
      { name: "description", content: "התחברות לפאנל הניהול של פטבוטיק." },
      { property: "og:title", content: "כניסה לניהול — פטבוטיק" },
      { property: "og:description", content: "התחברות לפאנל הניהול של פטבוטיק." },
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
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const safeRedirect = redirect.startsWith("/") ? redirect : "/admin";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("התחברת בהצלחה");
        void navigate({ to: safeRedirect });
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}${safeRedirect}` },
        });
        if (error) throw error;
        toast.success("נרשמת בהצלחה");
        void navigate({ to: safeRedirect });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "אירעה שגיאה");
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/auth?redirect=" + encodeURIComponent(safeRedirect),
    });
    if (result.error) {
      toast.error("ההתחברות עם Google נכשלה");
      return;
    }
    if (result.redirected) return;
    void navigate({ to: safeRedirect });
  };

  return (
    <div dir="rtl" className="min-h-screen flex items-center justify-center px-4 py-16 bg-gradient-to-b from-cream-100 to-cream-50">
      <div className="w-full max-w-md glass-card rounded-3xl p-8">
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-forest-600 text-cream-50 flex items-center justify-center mx-auto mb-4">
            <LogIn className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-forest-800">
            {mode === "signin" ? "כניסה לפאנל הניהול" : "יצירת חשבון"}
          </h1>
          <p className="text-sm text-forest-500 mt-1">גישה מאובטחת לניהול תוכן האתר</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-forest-700 mb-1">אימייל</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-forest-700 mb-1">סיסמה</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              placeholder="••••••••"
            />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === "signin" ? "כניסה" : "הרשמה"}
          </button>
        </form>

        <div className="flex items-center gap-3 my-5">
          <div className="h-px flex-1 bg-cream-300" />
          <span className="text-xs text-forest-400">או</span>
          <div className="h-px flex-1 bg-cream-300" />
        </div>

        <button onClick={google} className="btn-outline w-full">
          המשך עם Google
        </button>

        <p className="text-center text-sm text-forest-500 mt-6">
          {mode === "signin" ? "אין לכם חשבון?" : "כבר יש לכם חשבון?"}{" "}
          <button
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="text-forest-700 font-semibold underline"
          >
            {mode === "signin" ? "הרשמה" : "כניסה"}
          </button>
        </p>
      </div>
    </div>
  );
}

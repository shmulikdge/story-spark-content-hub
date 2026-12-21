import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { LogIn, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { supabase as client } from "@/integrations/supabase/client";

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
  const [busy, setBusy] = useState(false);

  const safeRedirect = redirect.startsWith("/") ? redirect : "/admin";

  // האימות נעשה בשרת (פונקציית admin-login) מול סודות הסביבה. הלקוח מקבל רק אסימון חד-פעמי.
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data, error } = await client.functions.invoke<{ tokenHash?: string; error?: string }>("admin-login", {
        body: { username, password },
      });
      if (error) {
        let message = "הכניסה נכשלה";
        try {
          const body = await (error as { context?: Response }).context?.json();
          if (body?.error) message = body.error;
        } catch { /* ignore */ }
        throw new Error(message);
      }
      if (!data?.tokenHash) throw new Error("הכניסה נכשלה");
      const { error: otpError } = await supabase.auth.verifyOtp({ token_hash: data.tokenHash, type: "magiclink" });
      if (otpError) throw otpError;
      toast.success("התחברת בהצלחה");
      void navigate({ to: safeRedirect });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "אירעה שגיאה");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen flex items-center justify-center px-4 py-16 bg-gradient-to-b from-cream-100 to-cream-50">
      <div className="w-full max-w-md glass-card rounded-3xl p-8">
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-forest-600 text-cream-50 flex items-center justify-center mx-auto mb-4">
            <LogIn className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-forest-800">כניסה לפאנל הניהול</h1>
          <p className="text-sm text-forest-500 mt-1">גישה מאובטחת לניהול תוכן האתר</p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="admin-username" className="block text-sm font-semibold text-forest-700 mb-1">שם משתמש</label>
            <input
              id="admin-username"
              type="text"
              required
              autoComplete="username"
              autoCapitalize="none"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="input-field"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="block text-sm font-semibold text-forest-700 mb-1">סיסמה</label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
            />
          </div>
          <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            כניסה
          </button>
        </form>
      </div>
    </div>
  );
}

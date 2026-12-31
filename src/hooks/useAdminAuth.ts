import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Session } from "@supabase/supabase-js";

export interface AdminAuthState {
  session: Session | null;
  isAdmin: boolean;
  loading: boolean;
  refresh: () => Promise<void>;
}

/** Session + admin-role state, verified server-side through is_admin() (role + second factor). */
export function useAdminAuth(): AdminAuthState {
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const check = useCallback(async (next: Session | null) => {
    setSession(next);
    if (!next) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    // is_admin() בודקת גם את אימות הדו-שלבי (סשן מנהל) כשהאכיפה פעילה
    const { data } = await supabase.rpc("is_admin");
    setIsAdmin(Boolean(data));
    setLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await check(data.session ?? null);
  }, [check]);

  useEffect(() => {
    void refresh();
    const { data: sub } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") return;
      void check(next ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [check, refresh]);

  return { session, isAdmin, loading, refresh };
}

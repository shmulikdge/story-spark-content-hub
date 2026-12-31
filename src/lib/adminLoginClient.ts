import { supabase as client } from "@/integrations/supabase/client";
import { functionErrorMessage } from "@/lib/enrichClient";

export interface Challenge { challengeId: string; emailHint: string; expiresIn: number; resendAfter: number }
export class LoginError extends Error {
  constructor(message: string, public code?: string, public retryAfter?: number) { super(message); }
}

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await client.functions.invoke<T & { error?: string; code?: string; retryAfter?: number }>("admin-login", { body });
  if (error || !data || (data as { error?: string }).error) {
    let code: string | undefined, retryAfter: number | undefined;
    try {
      const j = await (error as { context?: Response } | null)?.context?.clone().json();
      code = j?.code; retryAfter = j?.retryAfter;
    } catch { /* not json */ }
    throw new LoginError(await functionErrorMessage(error, data, "הכניסה נכשלה"), code, retryAfter);
  }
  return data;
}

export const startLogin = (username: string, password: string) => call<Challenge>({ action: "login", username, password });
export const resendCode = (challengeId: string) => call<Challenge>({ action: "resend", challengeId });
export const verifyCode = (challengeId: string, code: string) => call<{ accessToken: string; refreshToken: string }>({ action: "verify", challengeId, code });

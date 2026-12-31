import { describe, expect, it, vi } from "vitest";
import { createAdminLoginHandler, maskEmail, safeEqual, MAX_CODE_ATTEMPTS, type Challenge, type VerifyResult } from "../../supabase/functions/admin-login/handler";

const secrets: Record<string, string> = { ADMIN_USERNAME: "owner", ADMIN_PASSWORD: "correct horse", ADMIN_EMAIL: "Owner@Example.com" };

function make(opts: { env?: (n: string) => string | undefined; verify?: VerifyResult; send?: "sent" | "rate_limited" | "failed"; ensureFails?: boolean } = {}) {
  let t = 1_000_000;
  const challenges = new Map<string, Challenge>();
  const failures: { ip: string; at: number }[] = [];
  let n = 0;
  const verifyCode = vi.fn(async (_e: string, code: string): Promise<VerifyResult> => opts.verify ?? (code === "123456" ? { ok: true, accessToken: "at", refreshToken: "rt", userId: "u1", sessionId: "s1" } : { ok: false, reason: "invalid" }));
  const sendCode = vi.fn(async () => opts.send ?? "sent");
  const recordSession = vi.fn(async () => {});
  const ensureAdminUser = vi.fn(async () => { if (opts.ensureFails) throw new Error("x"); });
  const store = {
    failuresSince: async (ip: string | null, since: number) => failures.filter((f) => f.at >= since && (ip === null || f.ip === ip)).length,
    recordFailure: async (ip: string) => { failures.push({ ip, at: t }); },
    createChallenge: async (_ip: string, resendCount: number, expiresAt: number) => { const c = { id: `00000000-0000-0000-0000-${String(++n).padStart(12, "0")}`, createdAt: t, expiresAt, attempts: 0, consumed: false, resendCount }; challenges.set(c.id, c); return c; },
    getChallenge: async (id: string) => challenges.get(id) ?? null,
    bumpAttempts: async (id: string) => { const c = challenges.get(id)!; c.attempts++; return c.attempts; },
    close: async (id: string) => { const c = challenges.get(id); if (c) c.consumed = true; },
  };
  const handler = createAdminLoginHandler({ env: opts.env ?? ((k) => secrets[k]), now: () => t, sleep: async () => {}, store, ensureAdminUser, sendCode, verifyCode, recordSession });
  return { handler, verifyCode, sendCode, recordSession, ensureAdminUser, challenges, advance: (ms: number) => { t += ms; } };
}
const post = (body: unknown, ip = "1.1.1.1") => new Request("https://x.test/", { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify(body) });
const json = async (r: Response) => (await r.json()) as Record<string, unknown>;
const login = async (m: ReturnType<typeof make>) => (await json(await m.handler(post({ username: "owner", password: "correct horse" }))))["challengeId"] as string;

describe("admin-login: step 1 (password)", () => {
  it("compares secrets in constant time on hashes", async () => {
    expect(await safeEqual("a", "a")).toBe(true);
    expect(await safeEqual("a", "b")).toBe(false);
    expect(await safeEqual("a", "aa")).toBe(false);
  });
  it("is disabled until the secrets and a real admin email are configured", async () => {
    expect((await make({ env: () => undefined }).handler(post({ username: "owner", password: "x" }))).status).toBe(503);
    const noEmail = make({ env: (k) => (k === "ADMIN_EMAIL" ? undefined : secrets[k]) });
    const r = await noEmail.handler(post({ username: "owner", password: "correct horse" }));
    expect(r.status).toBe(503);
    expect((await json(r))["code"]).toBe("EMAIL_NOT_CONFIGURED");
    expect(noEmail.sendCode).not.toHaveBeenCalled();
  });
  it("rejects wrong credentials without sending a code", async () => {
    const m = make();
    expect((await m.handler(post({ username: "owner", password: "nope" }))).status).toBe(401);
    expect((await m.handler(post({ username: "other", password: "correct horse" }))).status).toBe(401);
    expect(m.sendCode).not.toHaveBeenCalled();
  });
  it("sends a code, returns only a masked email hint and never a session or the password", async () => {
    const m = make();
    const res = await m.handler(post({ username: "owner", password: "correct horse" }));
    expect(res.status).toBe(200);
    const text = await res.text();
    const body = JSON.parse(text);
    expect(body.emailHint).toBe("o***@example.com");
    expect(body.accessToken).toBeUndefined();
    expect(text).not.toContain("correct horse");
    expect(m.sendCode).toHaveBeenCalledWith("owner@example.com");
    expect(m.recordSession).not.toHaveBeenCalled();
  });
  it("rate-limits an address after repeated failures, even with the right password", async () => {
    const m = make();
    for (let i = 0; i < 5; i++) await m.handler(post({ username: "owner", password: "bad" }, "9.9.9.9"));
    expect((await m.handler(post({ username: "owner", password: "correct horse" }, "9.9.9.9"))).status).toBe(429);
    expect(m.sendCode).not.toHaveBeenCalled();
    expect((await m.handler(post({ username: "owner", password: "correct horse" }, "8.8.8.8"))).status).toBe(200);
  });
  it("only accepts POST with a JSON body", async () => {
    const m = make();
    expect((await m.handler(new Request("https://x.test/", { method: "GET" }))).status).toBe(405);
    expect((await m.handler(new Request("https://x.test/", { method: "POST", body: "nope" }))).status).toBe(400);
  });
});

describe("admin-login: step 2 (email code)", () => {
  it("grants a session only after a valid code, and records the admin session", async () => {
    const m = make();
    const id = await login(m);
    const res = await m.handler(post({ action: "verify", challengeId: id, code: "123456" }));
    expect(res.status).toBe(200);
    expect(await json(res)).toEqual({ accessToken: "at", refreshToken: "rt" });
    expect(m.recordSession).toHaveBeenCalledWith("u1", "s1", expect.any(Number));
    // הקוד חד-פעמי: אי אפשר להשתמש באותו אתגר שוב
    expect((await m.handler(post({ action: "verify", challengeId: id, code: "123456" }))).status).toBe(410);
  });
  it("rejects a bad format without spending an attempt", async () => {
    const m = make();
    const id = await login(m);
    expect((await m.handler(post({ action: "verify", challengeId: id, code: "12ab" }))).status).toBe(400);
    expect(m.challenges.get(id)!.attempts).toBe(0);
  });
  it("counts down attempts and locks the code after 5 wrong tries, even if the 6th is right", async () => {
    const m = make();
    const id = await login(m);
    const left: unknown[] = [];
    for (let i = 0; i < MAX_CODE_ATTEMPTS; i++) { const r = await m.handler(post({ action: "verify", challengeId: id, code: "000000" }, `7.7.7.${i}`)); left.push((await json(r))["attemptsLeft"]); }
    expect(left.slice(0, 4)).toEqual([4, 3, 2, 1]);
    const locked = await m.handler(post({ action: "verify", challengeId: id, code: "123456" }, "6.6.6.6"));
    expect(locked.status).toBe(429);
    expect((await json(locked))["code"]).toBe("CHALLENGE_LOCKED");
    expect(m.recordSession).not.toHaveBeenCalled();
  });
  it("blocks parallel guesses beyond the attempt limit", async () => {
    const m = make();
    const id = await login(m);
    m.challenges.get(id)!.attempts = MAX_CODE_ATTEMPTS; // כבר נוצל
    expect((await m.handler(post({ action: "verify", challengeId: id, code: "123456" }))).status).toBe(429);
    expect(m.verifyCode).not.toHaveBeenCalled();
  });
  it("reports expired codes clearly", async () => {
    const m = make();
    const id = await login(m);
    m.advance(11 * 60_000);
    const r = await m.handler(post({ action: "verify", challengeId: id, code: "123456" }));
    expect(r.status).toBe(410);
    expect((await json(r))["code"]).toBe("CODE_EXPIRED");
    const m2 = make({ verify: { ok: false, reason: "expired" } });
    const id2 = await login(m2);
    expect((await json(await m2.handler(post({ action: "verify", challengeId: id2, code: "123456" }))))["code"]).toBe("CODE_EXPIRED");
  });
  it("rejects unknown or malformed challenge ids", async () => {
    const m = make();
    expect((await m.handler(post({ action: "verify", challengeId: "nope", code: "123456" }))).status).toBe(410);
    expect((await m.handler(post({ action: "verify", challengeId: "00000000-0000-0000-0000-00000000dead", code: "123456" }))).status).toBe(410);
  });
  it("enforces a 60s cooldown on resend, then issues a fresh challenge and retires the old one", async () => {
    const m = make();
    const id = await login(m);
    const early = await m.handler(post({ action: "resend", challengeId: id }));
    expect(early.status).toBe(429);
    expect((await json(early))["retryAfter"]).toBeGreaterThan(0);
    m.advance(61_000);
    const ok = await m.handler(post({ action: "resend", challengeId: id }));
    expect(ok.status).toBe(200);
    const next = (await json(ok))["challengeId"] as string;
    expect(next).not.toBe(id);
    expect(m.challenges.get(id)!.consumed).toBe(true);
    expect((await m.handler(post({ action: "verify", challengeId: id, code: "123456" }))).status).toBe(410);
    expect((await m.handler(post({ action: "verify", challengeId: next, code: "123456" }))).status).toBe(200);
  });
  it("surfaces mail provider rate limits and failures", async () => {
    expect((await make({ send: "rate_limited" }).handler(post({ username: "owner", password: "correct horse" }))).status).toBe(429);
    const failed = await make({ send: "failed" }).handler(post({ username: "owner", password: "correct horse" }));
    expect(failed.status).toBe(502);
    expect((await json(failed))["code"]).toBe("SEND_FAILED");
  });
  it("never puts the code into responses", async () => {
    const m = make();
    const id = await login(m);
    const text = await (await m.handler(post({ action: "verify", challengeId: id, code: "654321" }))).text();
    expect(text).not.toContain("654321");
    expect(maskEmail("abc@x.io")).toBe("a***@x.io");
  });
});

import { toYouTubeEmbed, youTubeId, youTubeThumbnail } from "@/lib/content";

describe("YouTube link parsing", () => {
  const id = "dQw4w9WgXcQ";
  it.each([
    `https://www.youtube.com/watch?v=${id}`,
    `https://youtube.com/watch?v=${id}&t=42s`,
    `https://m.youtube.com/watch?v=${id}`,
    `https://youtu.be/${id}`,
    `https://youtu.be/${id}?si=abc`,
    `youtu.be/${id}`,
    `https://www.youtube.com/embed/${id}`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/live/${id}`,
    id,
  ])("extracts the id from %s", (input) => {
    expect(youTubeId(input)).toBe(id);
    expect(toYouTubeEmbed(input)).toBe(`https://www.youtube.com/embed/${id}`);
  });
  it("builds a thumbnail and rejects non-YouTube links", () => {
    expect(youTubeThumbnail(`https://youtu.be/${id}`)).toBe(`https://img.youtube.com/vi/${id}/hqdefault.jpg`);
    expect(youTubeId("https://evil.test/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(youTubeId("not a link")).toBeNull();
  });

  describe("CORS", () => {
    const origin = "https://www.ourpetpath.com";
    it("answers the preflight with 204, no body and full CORS headers", async () => {
      const { handler } = make();
      const res = await handler(new Request("https://x.test/", { method: "OPTIONS", headers: { origin, "access-control-request-method": "POST", "access-control-request-headers": "authorization,content-type,apikey" } }));
      expect(res.status).toBe(204);
      expect(res.headers.get("access-control-allow-origin")).toBe("*");
      expect(res.headers.get("access-control-allow-methods")).toContain("POST");
      expect(res.headers.get("access-control-allow-headers")).toContain("apikey");
      expect(await res.text()).toBe("");
    });
    it("adds CORS headers to success and every error response", async () => {
      const { handler } = make();
      const cases = [
        await handler(post({ username: "owner", password: "correct horse" })),
        await handler(post({ username: "owner", password: "bad" })),
        await handler(post({})),
        await handler(new Request("https://x.test/", { method: "GET" })),
        await handler(new Request("https://x.test/", { method: "POST", body: "not json" })),
        await make({ env: () => undefined }).handler(post({ username: "a", password: "b" })),
      ];
      expect(cases.map((r) => r.status)).toEqual([200, 401, 400, 405, 400, 503]);
      for (const r of cases) expect(r.headers.get("access-control-allow-origin")).toBe("*");
    });
    it("returns a CORS-enabled 500 when session issuing throws", async () => {
      const handler = make({ ensureFails: true }).handler;
      const res = await handler(post({ username: "owner", password: "correct horse" }));
      expect(res.status).toBe(500);
      expect(res.headers.get("access-control-allow-origin")).toBe("*");
    });
  });
});

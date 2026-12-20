import { describe, expect, it, vi } from "vitest";
import { createAdminLoginHandler, safeEqual } from "../../supabase/functions/admin-login/handler";

const secrets: Record<string, string> = { ADMIN_USERNAME: "owner", ADMIN_PASSWORD: "correct horse" };
const make = (env: (n: string) => string | undefined = (n) => secrets[n]) => {
  const issueSession = vi.fn(async () => ({ tokenHash: "hash123" }));
  const handler = createAdminLoginHandler({ env, issueSession, sleep: async () => {} });
  return { handler, issueSession };
};
const post = (body: unknown, ip = "1.1.1.1") => new Request("https://x.test/", { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify(body) });

describe("admin-login", () => {
  it("compares secrets in constant time on hashes", async () => {
    expect(await safeEqual("a", "a")).toBe(true);
    expect(await safeEqual("a", "b")).toBe(false);
    expect(await safeEqual("a", "aa")).toBe(false);
  });
  it("is disabled until the secrets are configured", async () => {
    const { handler, issueSession } = make(() => undefined);
    expect((await handler(post({ username: "owner", password: "x" }))).status).toBe(503);
    expect(issueSession).not.toHaveBeenCalled();
  });
  it("rejects wrong credentials without issuing a session", async () => {
    const { handler, issueSession } = make();
    expect((await handler(post({ username: "owner", password: "nope" }))).status).toBe(401);
    expect((await handler(post({ username: "other", password: "correct horse" }))).status).toBe(401);
    expect(issueSession).not.toHaveBeenCalled();
  });
  it("issues a one-time token for the right credentials and never echoes the password", async () => {
    const { handler, issueSession } = make();
    const res = await handler(post({ username: "owner", password: "correct horse" }));
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({ tokenHash: "hash123" });
    expect(text).not.toContain("correct horse");
    expect(issueSession).toHaveBeenCalledTimes(1);
  });
  it("locks out an address after repeated failures, even with the right password", async () => {
    const { handler, issueSession } = make();
    for (let i = 0; i < 5; i++) await handler(post({ username: "owner", password: "bad" }, "9.9.9.9"));
    expect((await handler(post({ username: "owner", password: "correct horse" }, "9.9.9.9"))).status).toBe(429);
    expect(issueSession).not.toHaveBeenCalled();
  });
  it("only accepts POST with a JSON body", async () => {
    const { handler } = make();
    expect((await handler(new Request("https://x.test/", { method: "GET" }))).status).toBe(405);
    expect((await handler(new Request("https://x.test/", { method: "POST", body: "nope" }))).status).toBe(400);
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
        await make(() => undefined).handler(post({ username: "a", password: "b" })),
      ];
      expect(cases.map((r) => r.status)).toEqual([200, 401, 400, 405, 400, 503]);
      for (const r of cases) expect(r.headers.get("access-control-allow-origin")).toBe("*");
    });
    it("returns a CORS-enabled 500 when session issuing throws", async () => {
      const handler = createAdminLoginHandler({ env: (n) => secrets[n], issueSession: async () => { throw new Error("x"); }, sleep: async () => {} });
      const res = await handler(post({ username: "owner", password: "correct horse" }));
      expect(res.status).toBe(500);
      expect(res.headers.get("access-control-allow-origin")).toBe("*");
    });
  });
});

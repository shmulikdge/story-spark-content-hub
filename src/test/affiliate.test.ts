import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  applyWithdrawal, countClicks, detectSourceWith, emptyEarning, normalizeDomains, normalizeEarning, summarizeSources, totalsByCurrency,
  type AffiliateSource, type Earning,
} from "@/lib/affiliate";

const src = (slug: string, min: number, cur = "USD"): AffiliateSource => ({
  slug, display_name: slug, base_domains: [], is_active: true, default_commission_rate: null,
  min_payout_amount: min, payout_currency: cur, payout_method: null, dashboard_url: null,
});
const e = (slug: string, p: number, a: number, w: number, cur = "USD", month = "2026-12-01"): Earning => ({
  ...emptyEarning(src(slug, 0, cur), month), pending_amount: p, approved_amount: a, withdrawn_amount: w,
});

describe("affiliate dashboard logic", () => {
  it("totals: earned = pending + approved + withdrawn, grouped by currency", () => {
    const t = totalsByCurrency([e("a", 5, 10, 20), e("b", 1, 2, 3, "ILS")]);
    expect(t["USD"]).toEqual({ earned: 35, pending: 5, approved: 10, withdrawn: 20 });
    expect(t["ILS"]?.earned).toBe(6);
  });
  it("progress and eligibility against the minimum payout", () => {
    const s = summarizeSources([src("a", 16), src("b", 50)], [e("a", 0, 20, 0), e("b", 0, 25, 0)], { a: 7 });
    expect(s[0]).toMatchObject({ eligible: true, progress: 1, clicks: 7 });
    expect(s[1]).toMatchObject({ eligible: false, progress: 0.5, clicks: 0 });
  });
  it("never counts rows in another currency toward a network's threshold", () => {
    const s = summarizeSources([src("a", 10, "USD")], [e("a", 0, 100, 0, "ILS")], {});
    expect(s[0]?.approved).toBe(0);
    expect(s[0]?.eligible).toBe(false);
  });
  it("zero minimum: eligible only when something is approved", () => {
    expect(summarizeSources([src("a", 0)], [], {})[0]?.eligible).toBe(false);
    expect(summarizeSources([src("a", 0)], [e("a", 0, 1, 0)], {})[0]?.eligible).toBe(true);
  });
  it("withdrawal moves approved to withdrawn and rejects overdraw", () => {
    const r = applyWithdrawal(e("a", 0, 30, 5), 20, "2026-12-18");
    expect(r).toMatchObject({ approved_amount: 10, withdrawn_amount: 25, payout_status: "paid", payout_date: "2026-12-18" });
    expect(() => applyWithdrawal(e("a", 0, 10, 0), 11, "2026-12-18")).toThrow();
    expect(() => applyWithdrawal(e("a", 0, 10, 0), 0, "2026-12-18")).toThrow();
  });
  it("normalizes numeric strings from the database", () => {
    expect(normalizeEarning({ source_slug: "a", period_month: "2026-12-01", pending_amount: "1.50", approved_amount: "2", withdrawn_amount: null }).pending_amount).toBe(1.5);
  });
  it("counts clicks per store", () => {
    expect(countClicks([{ source_slug: "a" }, { source_slug: "a" }, { source_slug: "b" }])).toEqual({ a: 2, b: 1 });
  });
  it("detects built-in and database-defined sources, without touching the url", () => {
    expect(detectSourceWith("https://www.temu.com/x?a=1&aff=9")?.slug).toBe("temu");
    const custom = { ...src("zara", 0), base_domains: ["zara.com"], display_name: "Zara" };
    expect(detectSourceWith("https://www.zara.com/il/x", [custom])).toEqual({ slug: "zara", label: "Zara" });
    expect(detectSourceWith("https://evilzara.com/", [custom])).toBeNull();
  });
  it("normalizes domain input", () => {
    expect(normalizeDomains("https://www.Temu.com/x, share.temu.com temu.com")).toEqual(["temu.com", "share.temu.com"]);
  });
});

describe("migration", () => {
  const sql = readFileSync("supabase/migrations/20261218120000_affiliate_dashboard.sql", "utf8");
  it("seeds all required sources", () => {
    for (const s of ["aliexpress", "shein", "temu", "ebay", "amazon", "banggood", "dhgate", "ksp"]) expect(sql).toContain(`('${s}'`);
  });
  it("locks earnings and click reads to admins, allows only inserts for visitors", () => {
    expect(sql).toMatch(/earnings admin all[\s\S]*is_admin/);
    expect(sql).toMatch(/clicks admin read[\s\S]*is_admin/);
    expect(sql).not.toMatch(/grant select on public\.affiliate_clicks to anon/i);
    expect(sql).not.toMatch(/grant [^;]*on public\.affiliate_earnings to anon/i);
  });
});

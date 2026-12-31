import { describe, expect, it } from "vitest";
import { CONTACT_EMAIL, FAQ, PAGES, parseLang, LEGAL_PATHS } from "@/data/legal";
import { infoHead } from "@/lib/infoHead";
import { hrefFor } from "@/lib/site-nav";

describe("info pages content", () => {
  it("every page exists in both languages with sections", () => {
    for (const k of Object.keys(PAGES) as (keyof typeof PAGES)[]) {
      for (const l of ["he", "en"] as const) {
        expect(PAGES[k][l].title.length).toBeGreaterThan(2);
        expect(PAGES[k][l].sections.length).toBeGreaterThan(2);
      }
    }
    expect(FAQ.he.items).toHaveLength(FAQ.en.items.length);
    expect(FAQ.en.items.length).toBe(5);
  });
  it("states the required legal points", () => {
    const d = JSON.stringify(PAGES.disclosure.en);
    expect(d).toMatch(/no extra cost/);
    expect(d).toMatch(/Amazon Associates/);
    expect(d).toMatch(/eBay Partner Network/);
    expect(d).toMatch(/AliExpress Portals/);
    expect(JSON.stringify(PAGES.privacy.en)).toMatch(/does not process payments/);
    expect(JSON.stringify(PAGES.terms.en)).toMatch(/solely by the third-party merchant/);
    expect(JSON.stringify(PAGES.disclosure.he)).toContain("ללא עלות נוספת");
    expect(CONTACT_EMAIL).toBe("contact@ourpetpath.com");
  });
  it("parses language and builds hreflang/canonical", () => {
    expect(parseLang("en")).toBe("en");
    expect(parseLang("x")).toBe("he");
    const h = infoHead("faq", "en");
    expect(h.links.find((l) => l.rel === "canonical")!.href).toBe("https://www.ourpetpath.com/faq?lang=en");
    expect(h.links.filter((l) => l.rel === "alternate")).toHaveLength(3);
    expect(h.scripts.some((s) => s.children.includes("FAQPage"))).toBe(true);
  });
  it("footer navigation keys resolve to real paths", () => {
    for (const [k, p] of Object.entries(LEGAL_PATHS)) expect(hrefFor(k)).toBe(p);
  });
});

import { renderToString } from "react-dom/server";
import { Footer } from "@/components/layout/Footer";

describe("footer", () => {
  it("links to legal and support pages and keeps the disclosure line", () => {
    const html = renderToString(<Footer onNavigate={() => {}} />);
    for (const p of ["/about", "/faq", "/contact", "/disclosure", "/privacy", "/terms"]) expect(html).toContain(`href="${p}"`);
    expect(html).toContain("footer-disclosure");
    expect(html).toContain("ללא עלות נוספת");
  });
});

import { CONSENT_KEY, readConsent, saveConsent } from "@/lib/consent";
import { analyticsHead } from "@/lib/analytics";

describe("accessibility page and consent", () => {
  it("accessibility statement is bilingual and has the exemption note and contact", () => {
    for (const l of ["he", "en"] as const) {
      const c = PAGES.accessibility[l];
      expect(c.sections.length).toBeGreaterThan(3);
      expect(JSON.stringify(c)).toContain(CONTACT_EMAIL);
    }
    expect(JSON.stringify(PAGES.accessibility.en)).toMatch(/exempt/);
    expect(hrefFor("accessibility")).toBe("/accessibility");
  });
  it("reads only valid stored choices", () => {
    const store = (v: string | null) => ({ getItem: () => v });
    expect(readConsent(store(JSON.stringify({ choice: "all" })))).toBe("all");
    expect(readConsent(store(JSON.stringify({ choice: "essential" })))).toBe("essential");
    expect(readConsent(store(JSON.stringify({ choice: "x" })))).toBeNull();
    expect(readConsent(store("garbage"))).toBeNull();
    expect(readConsent(store(null))).toBeNull();
    expect(CONSENT_KEY).toBe("opp_consent");
  });
  it("head script gates GTM behind consent (no unconditional gtm.js load)", () => {
    const s = analyticsHead().scripts.map((x) => ("children" in x ? x.children : "")).join("\n");
    expect(s).toContain("oppLoadAnalytics");
    expect(s).toContain("choice==='all'");
    // gtm.js מופיע רק בתוך הפונקציה שמופעלת בהסכמה
    expect(s.indexOf("gtm.js")).toBeGreaterThan(s.indexOf("oppLoadAnalytics=function"));
  });
  it("footer exposes cookie settings and accessibility", () => {
    const html = renderToString(<Footer onNavigate={() => {}} />);
    expect(html).toContain("הגדרות עוגיות");
    expect(html).toContain('href="/accessibility"');
  });
  void saveConsent;
});

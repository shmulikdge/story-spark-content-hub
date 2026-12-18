import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ComparisonTable } from "@/components/site/ComparisonTable";
import { PersonalTip } from "@/components/site/PersonalTip";
import { AffiliateDisclosure } from "@/components/site/AffiliateDisclosure";

describe("content components", () => {
  it("renders the personal tip with heading", () => {
    const html = renderToStaticMarkup(<PersonalTip text="נסו שוב מחר" />);
    expect(html).toContain("טיפ אישי מהניסיון שלנו");
    expect(html).toContain("נסו שוב מחר");
  });
  it("comparison table marks affiliate links as sponsored", () => {
    const html = renderToStaticMarkup(<ComparisonTable columns={["מחיר"]} rows={[{ name: "A", values: ["10"], pick: true, href: "https://x.test/?a=1&b=2" }]} />);
    expect(html).toContain('rel="sponsored noopener noreferrer"');
    expect(html).toContain('target="_blank"');
    expect(html).toContain("מומלץ");
  });
  it("renders nothing for an empty comparison", () => {
    expect(renderToStaticMarkup(<ComparisonTable columns={[]} rows={[]} />)).toBe("");
  });
  it("disclosure renders", () => {
    expect(renderToStaticMarkup(<AffiliateDisclosure />)).toContain("affiliate-disclosure");
  });
});

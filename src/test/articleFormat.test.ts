import { describe, expect, it } from "vitest";
import { isValidSlug, parseBlocks, pasteToSections, slugify } from "@/lib/articleFormat";

describe("articleFormat", () => {
  it("pasteToSections splits headings, lists and tables", () => {
    const md = "# כותרת ראשית\n\nפתיח קצר\n\n## למה חשוב\n\n- אחד\n- שניים\n\n## השוואה\n\n| דגם | מחיר |\n|---|---|\n| א | 10 |\n";
    const r = pasteToSections(md);
    expect(r.title).toBe("כותרת ראשית");
    expect(r.sections.map((s) => s.headingHe)).toEqual(["", "למה חשוב", "השוואה"]);
    expect(parseBlocks(r.sections[1]!.bodyHe)[0]).toEqual({ type: "ul", items: ["אחד", "שניים"] });
    expect(parseBlocks(r.sections[2]!.bodyHe)[0]).toEqual({ type: "table", head: ["דגם", "מחיר"], rows: [["א", "10"]] });
  });
  it("plain text stays a paragraph", () => {
    expect(parseBlocks("שורה 1\nשורה 2")).toEqual([{ type: "p", text: "שורה 1\nשורה 2" }]);
  });
  it("slugify is url-safe english", () => {
    expect(slugify("Best No-Pull Harness!! 2026")).toBe("best-no-pull-harness-2026");
    expect(slugify("שלום")).toBe("");
    expect(isValidSlug("a-b-1")).toBe(true);
    expect(isValidSlug("A b")).toBe(false);
  });
});

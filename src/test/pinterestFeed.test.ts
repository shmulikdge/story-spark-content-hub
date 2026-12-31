import { describe, expect, it } from "vitest";
import { buildPinterestFeed, xmlEscape } from "@/lib/pinterestFeed";

const base = { title: 'מיטה & "כרית" <גדולה>', description: "תיאור", link: "https://www.ourpetpath.com/product/1", image: "https://cdn.x.com/a.jpg?x=1&y=2" };

describe("pinterest feed", () => {
  it("escapes XML and includes enclosure + media:content", () => {
    const xml = buildPinterestFeed([base]);
    expect(xml).toContain("&amp;");
    expect(xml).not.toContain("<גדולה>");
    expect(xml).toContain('<enclosure url="https://cdn.x.com/a.jpg?x=1&amp;y=2" length="0" type="image/jpeg"');
    expect(xml).toContain("<media:content");
    expect(xml).toContain('<rss version="2.0"');
  });
  it("drops items with no https image or title, and dedupes links", () => {
    const xml = buildPinterestFeed([{ ...base, image: "http://x/a.jpg" }, { ...base, title: " " }, base, { ...base, title: "dup" }]);
    expect(xml.match(/<item>/g)?.length).toBe(1);
  });
  it("xmlEscape strips control chars", () => {
    expect(xmlEscape("a\u0001b<")).toBe("ab&lt;");
  });
});

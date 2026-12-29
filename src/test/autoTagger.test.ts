import { describe, expect, it } from "vitest";
import { autoTag, mergeAutoTags } from "@/lib/autoTagger";

describe("autoTag", () => {
  it("English: no-pull dog harness, small, black", () => {
    const t = autoTag("Small Dog No-Pull Harness with front clip, black nylon, adjustable");
    expect(t.petTypes).toEqual(["dogs"]);
    expect(t.petSize).toBe("all"); // "adjustable" = כל הגדלים
    expect(t.useCases).toContain("no_pull");
    expect(t.colors).toEqual(["black"]);
    expect(t.materials).toContain("fabric");
  });
  it("Hebrew: חרדה + חתול, עם אותיות שימוש", () => {
    const t = autoTag("מיטה מרגיעה לחתול נגד חרדה, פלאפי בצבע אפור");
    expect(t.petTypes).toEqual(["cats"]);
    expect(t.useCases).toEqual(expect.arrayContaining(["anxiety", "comfort"]));
    expect(t.colors).toEqual(["gray"]);
    expect(t.materials).toContain("plush");
  });
  it("does not match 'cat' inside 'category' or 'catch'", () => {
    expect(autoTag("catch all category item").petTypes).toEqual([]);
  });
  it("single size is detected, notFor derived", () => {
    const t = autoTag("Large breed dog crate travel carrier");
    expect(t.petSize).toBe("large");
    expect(t.notFor).toBe("פחות מתאים לגזעים קטנים");
    expect(t.useCases).toContain("travel");
  });
  it("hygiene and training", () => {
    expect(autoTag("Dog nail clipper + toothbrush").useCases).toContain("hygiene");
    expect(autoTag("clicker training whistle for puppy").useCases).toContain("training");
    expect(autoTag("פאזל אינטראקטיבי לכלב").useCases).toContain("interactive");
  });
  it("manual override is never overwritten; arrays union otherwise", () => {
    const tags = autoTag("Dog toy black plastic");
    expect(mergeAutoTags({ colors: ["red"], tagsManual: true }, tags).colors).toEqual(["red"]);
    const merged = mergeAutoTags({ colors: ["red"], bestFor: "ידני" }, tags);
    expect(merged.colors).toEqual(["red", "black"]);
    expect(merged.bestFor).toBe("ידני");
  });
});

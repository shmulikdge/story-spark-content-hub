import { describe, expect, it } from "vitest";
import {
  contentStatus, displayThumbnail, displayTitle, filterAcademy, hasActiveAcademyFilters, lessonAttribution, parseAcademySearch, parseLessons, petCounts, slugify,
} from "@/lib/academy";
import type { VideoCourse } from "@/types";

const base: VideoCourse = {
  id: "c", slug: "c", kind: "course", lessonList: [], title: "Dog basics", titleHe: "יסודות הכלבים", description: "", descriptionHe: "", thumbnail: "https://t.test/a.jpg",
  duration: "", level: "beginner", category: "dogs", lessons: 3, embedUrl: "",
};
const mk = (p: Partial<VideoCourse>): VideoCourse => ({ ...base, ...p });
const ready = { order: 1, title: "א", youtubeId: "dQw4w9WgXcQ" };

describe("academy lessons", () => {
  it("parses, orders and sanitizes lessons from jsonb", () => {
    const l = parseLessons([{ order: 2, title: "ב", youtubeId: "https://youtu.be/dQw4w9WgXcQ" }, { order: 1, title: "א", youtubeId: "bad" }, null, 5]);
    expect(l.map((x) => [x.order, x.youtubeId])).toEqual([[1, ""], [2, "dQw4w9WgXcQ"]]);
    expect(parseLessons("nope")).toEqual([]);
  });
  it("lesson attribution falls back to the course and derives the source url", () => {
    expect(lessonAttribution(ready, { creatorName: "Chan", sourceUrl: undefined })).toEqual({ creatorName: "Chan", sourceUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" });
    expect(lessonAttribution({ ...ready, creatorName: "Lesson", sourceUrl: "https://x.test/v" }, { creatorName: "Chan" })).toEqual({ creatorName: "Lesson", sourceUrl: "https://x.test/v" });
  });
  it("status: courses are ready only with a playable lesson; videos need a valid embed", () => {
    expect(contentStatus(mk({}))).toBe("soon");
    expect(contentStatus(mk({ lessonList: [ready] }))).toBe("ready");
    expect(contentStatus(mk({ kind: "video", embedUrl: "https://www.youtube.com/embed/g7h3k2m9" }))).toBe("soon");
    expect(contentStatus(mk({ kind: "video", embedUrl: "https://www.youtube.com/embed/dQw4w9WgXcQ" }))).toBe("ready");
  });
  it("thumbnail comes from the first ready lesson, otherwise the stored one", () => {
    expect(displayThumbnail(mk({ lessonList: [ready] }))).toContain("dQw4w9WgXcQ");
    expect(displayThumbnail(mk({}))).toBe("https://t.test/a.jpg");
  });
  it("shows a single-language title", () => {
    expect(displayTitle(base, "he")).toBe("יסודות הכלבים");
    expect(displayTitle(base, "en")).toBe("Dog basics");
    expect(displayTitle({ title: "", titleHe: "רק עברית" }, "en")).toBe("רק עברית");
  });
  it("slugify", () => expect(slugify("Positive Training! 101")).toBe("positive-training-101"));
});

describe("academy filters", () => {
  const items = [
    mk({ id: "1", category: "dogs", level: "beginner", lessonList: [ready] }),
    mk({ id: "2", category: "cats", level: "advanced", title: "Cat clicker", titleHe: "קליקר חתולים" }),
    mk({ id: "3", category: "fish", level: "beginner", kind: "video", embedUrl: "https://youtu.be/dQw4w9WgXcQ", title: "Aquascape", titleHe: "אקווסקייפינג" }),
    mk({ id: "4", category: "birds", level: "intermediate", title: "Parrots", titleHe: "תוכים" }),
  ];
  const ids = (f: Parameters<typeof filterAcademy>[1]) => filterAcademy(items, f).map((v) => v.id);
  it("groups small pets and filters by level/status/kind/search", () => {
    expect(ids({ pet: "small" })).toEqual(["3", "4"]);
    expect(ids({ pet: "dogs" })).toEqual(["1"]);
    expect(ids({ level: "beginner" })).toEqual(["1", "3"]);
    expect(ids({ status: "ready" })).toEqual(["1", "3"]);
    expect(ids({ status: "soon" })).toEqual(["2", "4"]);
    expect(ids({ kind: "video" })).toEqual(["3"]);
    expect(ids({ q: "קליקר" })).toEqual(["2"]);
    expect(ids({ q: "  PARROTS " })).toEqual(["4"]);
    expect(ids({ pet: "cats", level: "beginner" })).toEqual([]);
  });
  it("pet counts respect the other filters", () => {
    expect(petCounts(items, {})).toEqual({ all: 4, dogs: 1, cats: 1, small: 2 });
    expect(petCounts(items, { level: "beginner", pet: "cats" })).toEqual({ all: 2, dogs: 1, cats: 0, small: 1 });
  });
  it("parses url params and detects active filters", () => {
    expect(parseAcademySearch({ pet: "dogs", level: "x", status: "soon", q: " a " })).toMatchObject({ pet: "dogs", level: undefined, status: "soon", q: "a" });
    expect(hasActiveAcademyFilters({})).toBe(false);
    expect(hasActiveAcademyFilters({ level: "advanced" })).toBe(true);
  });
});

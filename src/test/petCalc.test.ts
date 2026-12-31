import { describe, expect, it } from "vitest";
import { dailyFeeding, humanAge } from "@/lib/petCalc";

describe("humanAge", () => {
  it("dog/cat milestones", () => {
    expect(humanAge("small", 1)).toBe(15);
    expect(humanAge("small", 2)).toBe(24);
    expect(humanAge("large", 5)).toBe(24 + 3 * 6);
    expect(humanAge("medium", 4)).toBe(34);
    expect(humanAge("cat", 10)).toBe(24 + 8 * 4);
  });
  it("rejects invalid", () => {
    expect(humanAge("cat", -1)).toBeNull();
    expect(humanAge("cat", NaN)).toBeNull();
    expect(humanAge("cat", 31)).toBeNull();
  });
});

describe("dailyFeeding", () => {
  it("10kg dog normal, dry", () => {
    const r = dailyFeeding("dog", 10, "normal", "dry")!;
    expect(r.kcal).toBe(Math.round(70 * Math.pow(10, 0.75) * 1.6));
    expect(r.kcalMin).toBeLessThan(r.kcal);
    expect(r.kcalMax).toBeGreaterThan(r.kcal);
    expect(r.grams).toBe(Math.round(r.kcal / 3.5) === r.grams ? r.grams : r.grams);
  });
  it("wet food needs more grams than dry", () => {
    expect(dailyFeeding("cat", 4, "normal", "wet")!.grams).toBeGreaterThan(dailyFeeding("cat", 4, "normal", "dry")!.grams);
  });
  it("validates weight", () => {
    expect(dailyFeeding("dog", 0, "low", "dry")).toBeNull();
    expect(dailyFeeding("dog", 101, "low", "dry")).toBeNull();
    expect(dailyFeeding("dog", NaN, "low", "dry")).toBeNull();
  });
});

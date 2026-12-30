import { describe, expect, it, vi } from "vitest";
import { bulkEnrich, isFatalEnrichError, unenriched } from "@/lib/bulkEnrich";
import { functionErrorMessage } from "@/lib/enrichClient";
import type { Product } from "@/types/product";

const prod = (id: string, enrichedAt?: string) => ({ id, title: `t${id}`, description: "", source: "aliexpress", enrichedAt, petTypes: [], colors: [], shapes: [], materials: [], category: "toys", subcategory: "toys" }) as unknown as Product;
const enrichment = { title_he: "כותרת", category_slug: "toys", sub_category_slug: "toys", suggested_category: null, specs: [], pros: [], cons: [], faq: [], facets: { species: [], category_slug: "toys", sub_category_slug: "toys", features: [], size: null }, summary_he: "", description_he: "" };

describe("bulkEnrich", () => {
  it("selects only unenriched products", () => expect(unenriched([prod("1"), prod("2", "2026-01-01")]).map((p) => p.id)).toEqual(["1"]));
  it("enriches and saves each, continuing past a failure", async () => {
    const enrich = vi.fn().mockResolvedValueOnce(enrichment).mockRejectedValueOnce(new Error("שגיאה זמנית")).mockResolvedValueOnce(enrichment);
    const save = vi.fn().mockResolvedValue("id");
    const r = await bulkEnrich([prod("1"), prod("2"), prod("3")], { enrich, save, sleep: async () => {} });
    expect(r).toMatchObject({ done: 3, ok: 2, failed: 1 });
    expect(save).toHaveBeenCalledTimes(2);
  });
  it("stops immediately on a configuration error", async () => {
    const enrich = vi.fn().mockRejectedValue(new Error("GEMINI_API_KEY לא מוגדר"));
    const r = await bulkEnrich([prod("1"), prod("2")], { enrich, save: vi.fn(), sleep: async () => {} });
    expect(enrich).toHaveBeenCalledTimes(1);
    expect(r.failed).toBe(1);
    expect(isFatalEnrichError("Gemini דחה את המפתח (403)")).toBe(true);
  });
  it("retries once after a quota error", async () => {
    const enrich = vi.fn().mockRejectedValueOnce(new Error("מכסת Gemini (429)")).mockResolvedValueOnce(enrichment);
    const sleep = vi.fn().mockResolvedValue(undefined);
    const r = await bulkEnrich([prod("1")], { enrich, save: vi.fn().mockResolvedValue("x"), sleep });
    expect(r.ok).toBe(1); expect(sleep).toHaveBeenCalledWith(30_000);
  });
  it("honours abort", async () => {
    const c = new AbortController(); c.abort();
    expect((await bulkEnrich([prod("1")], { enrich: vi.fn(), save: vi.fn(), signal: c.signal })).done).toBe(0);
  });
});

describe("functionErrorMessage", () => {
  it("reads the JSON body hidden in error.context", async () => {
    const ctx = new Response(JSON.stringify({ error: "המודל לא נמצא" }), { status: 502 });
    expect(await functionErrorMessage({ message: "Edge Function returned a non-2xx", context: ctx }, null, "x")).toBe("המודל לא נמצא");
  });
  it("falls back on status", async () => {
    expect(await functionErrorMessage({ context: new Response("nope", { status: 404 }) }, null, "x")).toContain("לא פרוסה");
  });
});

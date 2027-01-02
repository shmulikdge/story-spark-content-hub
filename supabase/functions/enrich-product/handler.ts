import { createAdminAiHandler, type AdminAiDeps } from "../_shared/adminAi.ts";
import { buildImportAlert } from "../_shared/importAlert.ts";
import { buildEnrichPrompt, callGemini, ENRICH_SCHEMA, parseEnrichment, type TaxonomyCategory } from "../_shared/enrich.ts";

const SLUG = /^[a-z0-9_-]{1,40}$/;
/** קלט: { title, description?, store?, taxonomy: [{slug, subs[]}] }. מחזיר Enrichment מאומת. לא כותב למסד: הלקוח שומר דרך מסלול השמירה הרגיל. */
export function createEnrichHandler(deps: AdminAiDeps) {
  return createAdminAiHandler(deps, async (body, apiKey, model) => {
    const title = typeof body["title"] === "string" ? body["title"].trim() : "";
    if (title.length < 3 || title.length > 400) throw new Error("BAD_INPUT");
    const rawTax = Array.isArray(body["taxonomy"]) ? body["taxonomy"] : [];
    const taxonomy: TaxonomyCategory[] = rawTax.slice(0, 30).flatMap((c) => {
      const o = c as Record<string, unknown>;
      const subs = Array.isArray(o["subs"]) ? (o["subs"] as unknown[]).filter((s): s is string => typeof s === "string" && SLUG.test(s)).slice(0, 40) : [];
      return typeof o["slug"] === "string" && SLUG.test(o["slug"]) ? [{ slug: o["slug"], subs }] : [];
    });
    if (!taxonomy.length) throw new Error("BAD_INPUT");
    const input = { title, description: typeof body["description"] === "string" ? body["description"] : "", store: typeof body["store"] === "string" ? body["store"] : "" };
    const text = await callGemini(buildEnrichPrompt(input, taxonomy), ENRICH_SCHEMA, { apiKey, ...(model ? { model } : {}), ...(deps.fetchImpl ? { fetchImpl: deps.fetchImpl } : {}) });
    const enrichment = parseEnrichment(text, taxonomy, title);
    return { ...enrichment, import_alert: buildImportAlert(title, input.description) };
  });
}

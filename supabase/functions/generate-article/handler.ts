import { createAdminAiHandler, type AdminAiDeps } from "../_shared/adminAi.ts";
import { callGemini } from "../_shared/enrich.ts";
import { ARTICLE_SCHEMA, buildArticlePrompt, parseArticle } from "../_shared/articleGen.ts";

/** קלט: { topic, language: 'he', targetProducts?: string[] }. פלט: JSON לשדות מודל "מאמר חדש". לא מפרסם ולא כותב למסד. */
export function createArticleHandler(deps: AdminAiDeps) {
  return createAdminAiHandler(deps, async (body, apiKey, model) => {
    const topic = typeof body["topic"] === "string" ? body["topic"].trim() : "";
    if (topic.length < 3 || topic.length > 200) throw new Error("BAD_INPUT");
    if (body["language"] !== undefined && body["language"] !== "he") throw new Error("BAD_INPUT");
    const targets = Array.isArray(body["targetProducts"]) ? (body["targetProducts"] as unknown[]).filter((t): t is string => typeof t === "string").slice(0, 8) : [];
    const text = await callGemini(buildArticlePrompt(topic, targets), ARTICLE_SCHEMA, { apiKey, ...(model ? { model } : {}), ...(deps.fetchImpl ? { fetchImpl: deps.fetchImpl } : {}) });
    return parseArticle(text);
  });
}

// העשרת מוצר ב-LLM (Gemini). לוגיקה טהורה: בניית פרומפט ואימות פלט. אין תלות בחנות מסוימת.
// כל פלט מה-LLM נחשב לא אמין: רק ערכים מתוך הרשימות המותרות עוברים, ושדות חופשיים נחתכים.

export type Species = "dog" | "cat" | "bird" | "rodent" | "fish";
export const SPECIES: Species[] = ["dog", "cat", "bird", "rodent", "fish"];
export const SPECIES_TO_PET: Record<Species, string> = { dog: "dogs", cat: "cats", bird: "birds", rodent: "rodents", fish: "fish" };
export const PET_TO_SPECIES: Record<string, Species> = { dogs: "dog", cats: "cat", birds: "bird", rodents: "rodent", fish: "fish" };

export interface TaxonomyCategory { slug: string; subs: string[] }

export interface Enrichment {
  title_he: string;
  category_slug: string;
  sub_category_slug: string;
  /** כשהמודל לא מצא קטגוריה מתאימה: הצעה לאדמין (לא נוצרת אוטומטית) */
  suggested_category: string | null;
  specs: { label: string; value: string }[];
  pros: string[];
  cons: string[];
  faq: { q: string; a: string }[];
  facets: { species: Species[]; category_slug: string; sub_category_slug: string; features: string[]; size: "small" | "medium" | "large" | null };
  summary_he: string;
  /** תיאור מפורט בעברית (2-3 פסקאות קצרות) רק ממה שנאמר בקלט. */
  description_he: string;
  /** התראת יבוא (דטרמיניסטית, לא מה-AI): רק כשזוהה רכיב אלחוט/תקשורת. */
  import_alert?: string | null;
}

const FEATURE_RE = /^[a-z0-9][a-z0-9_-]{0,23}$/;
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, n) : "");
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** מחיל תקרת 8 מילים ושומר מונחים טכניים כפי שהם. */
export function capWords(title: string, max = 8): string {
  const words = title.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  return words.slice(0, max).join(" ");
}

export function buildEnrichPrompt(input: { title: string; description?: string; store?: string }, taxonomy: TaxonomyCategory[]): string {
  const tax = taxonomy.map((c) => `${c.slug}: ${c.subs.join(", ")}`).join("\n");
  return [
    "You are a product editor for a Hebrew pet-gear affiliate site. Return ONLY JSON.",
    "Rules:",
    "- title_he: natural concise Hebrew marketing title, MAX 8 words, no keyword spam or repetition. Keep technical terms (GPS, 4G, USB, LED, Bluetooth, WiFi) in Latin as written.",
    "- Use ONLY information present in the input. Never invent specs, materials, dimensions, certifications, ratings or reviews. If unknown, omit the item.",
    "- category_slug and sub_category_slug MUST come from the list below. If nothing fits, use category 'accessories' with sub 'accessories' and set suggested_category to a short Hebrew name.",
    "- facets.species: subset of dog, cat, bird, rodent, fish. facets.features: lowercase English tokens like gps, 4g, waterproof, led, usb, adjustable (only if stated). facets.size: small|medium|large or null (only if stated).",
    "- description_he: 2-3 short Hebrew paragraphs (max 900 chars) describing what the product is, what it is for and what to check before buying (size, color, compatibility), using ONLY the input. No claims that are not in the input.",
    "- pros/cons: factual, derived from the input only, max 4 each. faq: max 4 Q/A pairs answerable from the input, in Hebrew. specs: label/value pairs in Hebrew.",
    "Allowed categories (slug: subs):",
    tax,
    "",
    `Store: ${clip(input.store, 40)}`,
    `Raw title: ${clip(input.title, 400)}`,
    `Description: ${clip(input.description, 1500)}`,
  ].join("\n");
}

export const ENRICH_SCHEMA = {
  type: "OBJECT",
  required: ["title_he", "category_slug", "sub_category_slug", "specs", "pros", "cons", "faq", "facets"],
  properties: {
    title_he: { type: "STRING" },
    category_slug: { type: "STRING" },
    sub_category_slug: { type: "STRING" },
    suggested_category: { type: "STRING" },
    summary_he: { type: "STRING" },
    description_he: { type: "STRING" },
    specs: { type: "ARRAY", items: { type: "OBJECT", required: ["label", "value"], properties: { label: { type: "STRING" }, value: { type: "STRING" } } } },
    pros: { type: "ARRAY", items: { type: "STRING" } },
    cons: { type: "ARRAY", items: { type: "STRING" } },
    faq: { type: "ARRAY", items: { type: "OBJECT", required: ["q", "a"], properties: { q: { type: "STRING" }, a: { type: "STRING" } } } },
    facets: {
      type: "OBJECT",
      properties: {
        species: { type: "ARRAY", items: { type: "STRING" } },
        features: { type: "ARRAY", items: { type: "STRING" } },
        size: { type: "STRING" },
      },
    },
  },
};

/** מאמת ומנקה את תשובת המודל. זורק INVALID_AI_RESPONSE אם אין JSON שמיש. */
export function parseEnrichment(text: string, taxonomy: TaxonomyCategory[], rawTitle: string): Enrichment {
  let v: unknown;
  try { v = JSON.parse(text); } catch { throw new Error("INVALID_AI_RESPONSE"); }
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("INVALID_AI_RESPONSE");
  const r = v as Record<string, unknown>;
  const titleHe = capWords(clip(r["title_he"], 120));
  if (!titleHe) throw new Error("INVALID_AI_RESPONSE");
  const cat = taxonomy.find((c) => c.slug === r["category_slug"]);
  const fallback = taxonomy.find((c) => c.slug === "accessories") ?? taxonomy[0];
  if (!fallback) throw new Error("NO_TAXONOMY");
  const chosen = cat ?? fallback;
  const sub = chosen.subs.includes(String(r["sub_category_slug"])) ? String(r["sub_category_slug"]) : (chosen.subs.includes(chosen.slug) ? chosen.slug : chosen.subs[0] ?? chosen.slug);
  const f = (r["facets"] && typeof r["facets"] === "object" ? r["facets"] : {}) as Record<string, unknown>;
  const species = [...new Set(arr(f["species"]).filter((s): s is Species => SPECIES.includes(s as Species)))];
  const features = [...new Set(arr(f["features"]).map((x) => clip(x, 24).toLowerCase()).filter((x) => FEATURE_RE.test(x)))].slice(0, 8);
  const size = ["small", "medium", "large"].includes(String(f["size"])) ? (String(f["size"]) as "small" | "medium" | "large") : null;
  const strings = (k: string, n: number) => arr(r[k]).map((x) => clip(x, 160)).filter(Boolean).slice(0, n);
  const suggested = !cat ? clip(r["suggested_category"], 60) || null : null;
  void rawTitle;
  return {
    title_he: titleHe,
    category_slug: chosen.slug,
    sub_category_slug: sub,
    suggested_category: suggested,
    specs: arr(r["specs"]).map((s) => ({ label: clip((s as Record<string, unknown>)?.["label"], 60), value: clip((s as Record<string, unknown>)?.["value"], 160) })).filter((s) => s.label && s.value).slice(0, 12),
    pros: strings("pros", 4),
    cons: strings("cons", 4),
    faq: arr(r["faq"]).map((s) => ({ q: clip((s as Record<string, unknown>)?.["q"], 160), a: clip((s as Record<string, unknown>)?.["a"], 400) })).filter((s) => s.q && s.a).slice(0, 4),
    facets: { species, category_slug: chosen.slug, sub_category_slug: sub, features, size },
    summary_he: clip(r["summary_he"], 300),
    description_he: typeof r["description_he"] === "string" ? r["description_he"].replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, 900) : "",
  };
}

export interface GeminiDeps { apiKey: string; model?: string; fetchImpl?: typeof fetch; signal?: AbortSignal }

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta";
const DEFAULT_MODEL = "gemini-2.5-flash";
/** סדר עדיפות כשהמודל המבוקש לא נמצא (404). */
const FALLBACK_MODELS = ["gemini-2.5-flash", "gemini-flash-latest", "gemini-2.5-flash-lite", "gemini-2.0-flash", "gemini-flash-lite-latest"];
let resolvedModel: string | null = null;

/** בוחר מודל Flash זמין לפי ListModels של אותו מפתח. null אם אין, או אם הרשימה לא נגישה. */
export async function pickAvailableModel(apiKey: string, preferred: string, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  try {
    const res = await fetchImpl(`${GEMINI_BASE}/models?pageSize=200`, { headers: { "x-goog-api-key": apiKey } });
    if (!res.ok) return null;
    const j = (await res.json()) as { models?: { name?: string; supportedGenerationMethods?: string[] }[] };
    const ok = new Set((j.models ?? []).filter((m) => m.supportedGenerationMethods?.includes("generateContent") && m.name).map((m) => String(m.name).replace(/^models\//, "")));
    for (const m of [preferred, ...FALLBACK_MODELS]) if (ok.has(m)) return m;
    // כל מודל flash יציב (לא preview/exp/tts/image) כמוצא אחרון
    return [...ok].find((m) => /^gemini-[\d.]+-flash(-lite)?$/.test(m)) ?? null;
  } catch { return null; }
}

async function geminiOnce(prompt: string, schema: unknown, d: GeminiDeps, model: string): Promise<Response> {
  return (d.fetchImpl ?? fetch)(`${GEMINI_BASE}/models/${model}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": d.apiKey },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", responseSchema: schema, temperature: 0.3, maxOutputTokens: 4096 },
    }),
    ...(d.signal ? { signal: d.signal } : {}),
  });
}

/** קריאה ל-Gemini (Google AI Studio). מחזיר את טקסט ה-JSON. ב-404 של מודל: ListModels ובחירת מודל זמין אוטומטית. */
export async function callGemini(prompt: string, schema: unknown, d: GeminiDeps): Promise<string> {
  const requested = d.model && /^[a-z0-9.-]{3,40}$/.test(d.model) ? d.model : DEFAULT_MODEL;
  let model = resolvedModel && requested === DEFAULT_MODEL ? resolvedModel : requested;
  let res = await geminiOnce(prompt, schema, d, model);
  if (res.status === 404) {
    const alt = await pickAvailableModel(d.apiKey, requested, d.fetchImpl ?? fetch);
    if (alt && alt !== model) {
      model = alt;
      res = await geminiOnce(prompt, schema, d, model);
      if (res.ok && requested === DEFAULT_MODEL) resolvedModel = alt;
    }
  }
  if (!res.ok) {
    // רק קוד סטטוס וסטטוס ספק (למשל PERMISSION_DENIED); לעולם לא גוף הבקשה או המפתח.
    let status = "";
    try { status = String(((await res.json()) as { error?: { status?: string } })?.error?.status ?? "").replace(/[^A-Z_]/g, "").slice(0, 40); } catch { /* ignore */ }
    throw new Error(res.status === 429 ? "AI_RATE_LIMITED" : `AI_HTTP_${res.status}${status ? `:${status}` : ""}:${model}`);
  }
  const j = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
  const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
  if (!text) throw new Error("INVALID_AI_RESPONSE");
  return text;
}

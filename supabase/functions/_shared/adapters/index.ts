import { amazonAdapter } from "./amazon.ts";
import { aliexpressAdapter } from "./aliexpress.ts";
import { ebayAdapter } from "./ebay.ts";
import { impactAdapter } from "./impact.ts";
import type { StoreSearchAdapter } from "./types.ts";

/** רישום מתאמי החיפוש. להוספת חנות: קובץ מתאם + שורה כאן. */
export const SEARCH_ADAPTERS: Record<string, StoreSearchAdapter> = {
  [aliexpressAdapter.store]: aliexpressAdapter,
  [impactAdapter.store]: impactAdapter,
  [ebayAdapter.store]: ebayAdapter,
  [amazonAdapter.store]: amazonAdapter,
};

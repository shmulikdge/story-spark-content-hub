import { aliexpressAdapter } from "./aliexpress.ts";
import { ebayAdapter } from "./ebay.ts";
import type { StoreAdapter } from "./types.ts";

/** רישום המתאמים. להוספת חנות עם API: קובץ מתאם חדש + שורה כאן + api_enabled=true ב-affiliate_sources. */
export const ADAPTERS: Record<string, StoreAdapter> = {
  [aliexpressAdapter.store]: aliexpressAdapter,
  [ebayAdapter.store]: ebayAdapter,
};

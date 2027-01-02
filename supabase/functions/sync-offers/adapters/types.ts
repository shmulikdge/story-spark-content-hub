// חוזה אחיד למתאמי חנויות. חנות חדשה = קובץ אחד שמממש StoreAdapter + שורה אחת ב-adapters/index.ts.

export interface OfferRef {
  /** מזהה המוצר בחנות (למשל מזהה AliExpress). */
  externalId: string;
  url: string;
}

export interface LiveOffer {
  price: number | null;
  originalPrice: number | null;
  inStock: boolean;
  /** מטבע המחיר כפי שהחנות החזירה. חסר = ILS (יעד הבקשה). */
  currency?: string;
  /** משלוח ליעד IL, רק כשה-API מחזיר נתון אמיתי. לא מנחשים. */
  shipping?: { cost: number | null; daysMin: number | null; daysMax: number | null };
}

/** תוצאה לכל externalId: נתונים חיים, או "missing" כשהחנות לא מחזירה את המוצר (לא זמין). */
export type SyncResult = Map<string, LiveOffer | "missing">;

export interface AdapterContext {
  env: (name: string) => string | undefined;
  fetchImpl: typeof fetch;
}

export interface StoreAdapter {
  /** ה-slug של החנות כפי שמופיע ב-affiliate_sources ובטבלת product_offers. */
  store: string;
  /** מקסימום פריטים בבקשה אחת. */
  batchSize: number;
  /** שמות הסודות הנדרשים. חסר סוד = דילוג על החנות, לא שגיאה. */
  requiredSecrets: string[];
  fetchLive(items: OfferRef[], ctx: AdapterContext): Promise<SyncResult>;
}

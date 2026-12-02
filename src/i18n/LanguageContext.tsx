import { translations } from './translations';

/** האתר בעברית בלבד. ה-hook נשאר כדי לרכז את כל הטקסטים בקובץ אחד. */
const value = {
  lang: 'he' as 'he' | 'en',
  dir: 'rtl' as 'rtl' | 'ltr',
  t: translations.he,
};

export function useLang() {
  return value;
}

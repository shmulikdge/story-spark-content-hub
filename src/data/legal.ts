// תוכן דפי אמון ותמיכה בשתי שפות. טקסט בלבד, ללא תלות ב-React, כדי שיהיה קל לבדוק ולעדכן.
export type PageLang = "he" | "en";
export const CONTACT_EMAIL = "contact@ourpetpath.com";
export const LEGAL_UPDATED = "2026-12-30";

export type LegalKey = "disclosure" | "privacy" | "terms" | "about" | "contact" | "faq" | "accessibility";
export const LEGAL_PATHS: Record<LegalKey, string> = {
  disclosure: "/disclosure", privacy: "/privacy", terms: "/terms", about: "/about", contact: "/contact", faq: "/faq", accessibility: "/accessibility",
};

export interface Section { h: string; p?: string[]; ul?: string[] }
export interface PageContent {
  title: string;
  description: string;
  intro: string;
  sections: Section[];
}
export interface FaqItem { q: string; a: string }

export const parseLang = (raw: unknown): PageLang => (raw === "en" ? "en" : "he");

export const UI = {
  he: {
    updated: "עודכן לאחרונה", switchTo: "English", switchLabel: "Switch to English", home: "דף הבית",
    contactEmail: "אימייל", name: "שם", email: "האימייל שלכם", message: "הודעה", send: "פתיחת הודעה במייל",
    formNote: "הטופס פותח את תוכנת המייל שלכם עם הודעה מוכנה. איננו שומרים את הפרטים באתר.",
    mailHint: "אפשר גם לכתוב לנו ישירות:", reply: "נשתדל לענות תוך כמה ימי עסקים.",
    footer: { support: "מידע ותמיכה", legal: "משפטי", about: "אודות", contact: "צור קשר", faq: "שאלות נפוצות", disclosure: "גילוי נאות", privacy: "מדיניות פרטיות", terms: "תנאי שימוש", accessibility: "הצהרת נגישות", cookies: "הגדרות עוגיות" },
    footerLine: "גילוי נאות: חלק מהקישורים באתר הם קישורי שותפים. אם תרכשו דרכם ייתכן שנקבל עמלה, ללא עלות נוספת עבורכם.",
  },
  en: {
    updated: "Last updated", switchTo: "עברית", switchLabel: "מעבר לעברית", home: "Home",
    contactEmail: "Email", name: "Your name", email: "Your email", message: "Message", send: "Open email draft",
    formNote: "The form opens your email app with a ready message. We do not store these details on the site.",
    mailHint: "You can also write to us directly:", reply: "We aim to reply within a few business days.",
    footer: { support: "Info & Support", legal: "Legal", about: "About", contact: "Contact", faq: "FAQ", disclosure: "Affiliate Disclosure", privacy: "Privacy Policy", terms: "Terms of Service", accessibility: "Accessibility Statement", cookies: "Cookie Settings" },
    footerLine: "Affiliate disclosure: some links are affiliate links. If you buy through them we may earn a commission at no extra cost to you.",
  },
} as const;

export const PAGES: Record<"disclosure" | "privacy" | "terms" | "about" | "accessibility", Record<PageLang, PageContent>> = {
  disclosure: {
    he: {
      title: "גילוי נאות על קישורי שותפים",
      description: "Our Pet Path משתתף בתוכניות שותפים. אם תרכשו דרך הקישורים ייתכן שנקבל עמלה, ללא עלות נוספת עבורכם.",
      intro: "אנחנו רוצים שתדעו בדיוק איך האתר מתפרנס. השקיפות הזו חשובה לנו, והיא חלק מהאמון שלכם בהמלצות שלנו.",
      sections: [
        { h: "תוכניות שותפים", p: ["ourpetpath.com משתתף בתוכניות שותפים של חנויות מקוונות, בהן Amazon Associates, eBay Partner Network, AliExpress Portals וחנויות שותפות נוספות."] },
        { h: "עמלה ללא עלות נוספת עבורכם", p: ["חלק מהקישורים באתר הם קישורי שותפים. כשאתם לוחצים על קישור כזה ומבצעים רכישה בחנות, ייתכן שנקבל עמלה קטנה מהחנות.", "העמלה משולמת לנו על ידי החנות, ואינה מייקרת את המחיר שאתם משלמים. המחיר זהה לזה שהייתם משלמים אילו נכנסתם לחנות ישירות."] },
        { h: "איך זה משפיע על ההמלצות", ul: ["בוחרים מוצרים לפי שימושיות, דירוגים וכדאיות, ולא לפי גובה העמלה.", "מוצרים מחנויות שונות מוצגים יחד בטבלת השוואה כדי שתוכלו לבחור את הצעה שמתאימה לכם.", "חלק מהמוצרים מופיעים ללא קישור שותפים, ואז אין לנו הכנסה מהם."] },
        { h: "הצהרה נדרשת של Amazon", p: ["כשותפי Amazon Associates, אנחנו מרוויחים מרכישות מזכות. הצהרה זו חלה על קישורים לאמזון בלבד."] },
        { h: "שאלות", p: [`לכל שאלה על הגילוי הזה אפשר לכתוב אלינו: ${CONTACT_EMAIL}`] },
      ],
    },
    en: {
      title: "Affiliate Disclosure",
      description: "Our Pet Path participates in affiliate programs. If you buy through our links we may earn a commission at no extra cost to you.",
      intro: "We want you to know exactly how this site earns money. Transparency is part of the trust you place in our recommendations.",
      sections: [
        { h: "Affiliate programs", p: ["ourpetpath.com participates in affiliate programs run by online stores, including Amazon Associates, the eBay Partner Network, AliExpress Portals and other partner stores."] },
        { h: "A commission at no extra cost to you", p: ["Some links on this site are affiliate links. When you click one and make a purchase at the store, we may earn a small commission from that store.", "The commission is paid to us by the store and does not increase the price you pay. The price is the same as if you had gone to the store directly."] },
        { h: "How this affects our recommendations", ul: ["Products are chosen for usefulness, ratings and value, not for the size of the commission.", "Offers from different stores are shown together in a comparison table so you can pick what suits you.", "Some products appear without an affiliate link, in which case we earn nothing from them."] },
        { h: "Required Amazon statement", p: ["As an Amazon Associate we earn from qualifying purchases. This statement applies to Amazon links only."] },
        { h: "Questions", p: [`If you have a question about this disclosure, write to us at ${CONTACT_EMAIL}`] },
      ],
    },
  },
  privacy: {
    he: {
      title: "מדיניות פרטיות",
      description: "איזה מידע האתר אוסף, איך משתמשים בעוגיות ובאנליטיקס, ומה קורה כשעוברים לחנויות חיצוניות.",
      intro: "אנחנו אוספים כמה שפחות מידע. אין באתר הרשמה או חשבון משתמש, ואי אפשר לקנות בו ישירות.",
      sections: [
        { h: "מה אנחנו לא עושים", ul: ["האתר אינו מעבד תשלומים ואינו שומר פרטי כרטיס אשראי.", "האתר אינו אוסף כתובות למשלוח ואינו מטפל במשלוחים.", "אין באתר חשבונות משתמשים, ואיננו מבקשים סיסמה או פרטים מזהים כדי לגלוש."] },
        { h: "עוגיות ואנליטיקס בסיסי", p: ["אנחנו משתמשים ב-Google Tag Manager וב-Google Analytics כדי להבין באופן מצטבר אילו עמודים וקטגוריות שימושיים, ואילו קישורים נלחצים. המידע נאסף בדרך כלל באמצעות עוגיות ומזהים טכניים, ועשוי לכלול כתובת IP מקוצרת, סוג דפדפן ומכשיר, ועמוד מפנה.", "האנליטיקס נטען רק אחרי שאישרתם \"אישור הכל\" בבאנר העוגיות. בחרתם \"הכרחיות בלבד\"? לא נטען שום אנליטיקס. אפשר לשנות בחירה בכל עת דרך \"הגדרות עוגיות\" בתחתית האתר, ואפשר גם לחסום או למחוק עוגיות בהגדרות הדפדפן.", "בנוסף אנחנו רושמים אצלנו, ללא מזהה אישי, שנלחץ קישור יוצא לחנות מסוימת, כדי לחשב הכנסות ולהבין אילו מוצרים מעניינים."] },
        { h: "העדפות שנשמרות בדפדפן שלכם", p: ["העדפות תצוגה, כמו שפה ומטבע, וכן פרטים טכניים קטנים כמו הצבעה בסקר, נשמרים בדפדפן שלכם (localStorage) ולא נשלחים אלינו. מחיקת נתוני האתר בדפדפן מסירה אותם."] },
        { h: "מעבר לחנויות חיצוניות", p: ["כשאתם לוחצים על \"קנה\" אתם עוברים לאתר של החנות (למשל eBay, AliExpress או Amazon). שם חלה מדיניות הפרטיות של אותה חנות, והיא אחראית לעוגיות, לתשלום ולמשלוח. קישורי שותפים כוללים מזהה שמאפשר לחנות לשייך את הרכישה אלינו."] },
        { h: "שיתוף מידע", p: ["איננו מוכרים מידע אישי. מידע אנליטי מצטבר מעובד על ידי ספקי השירות שציינו לעיל, בהתאם למדיניות שלהם."] },
        { h: "זכויות ויצירת קשר", p: [`לשאלות, בקשות לעיון או למחיקה של מידע שנוגע אליכם, כתבו אלינו: ${CONTACT_EMAIL}`, "אנחנו עשויים לעדכן מדיניות זו מעת לעת. התאריך העדכני מופיע בראש הדף."] },
      ],
    },
    en: {
      title: "Privacy Policy",
      description: "What data this site collects, how cookies and analytics are used, and what happens when you go to third-party stores.",
      intro: "We collect as little data as possible. There is no sign-up or user account on this site, and you cannot buy anything on it directly.",
      sections: [
        { h: "What we do not do", ul: ["ourpetpath.com does not process payments and does not store credit card details.", "It does not collect shipping addresses and does not handle shipping.", "There are no user accounts, and we do not ask for a password or identifying details to browse."] },
        { h: "Cookies and basic analytics", p: ["We use Google Tag Manager and Google Analytics to understand, in aggregate, which pages and categories are useful and which links are clicked. This data is typically collected through cookies and technical identifiers, and may include a shortened IP address, browser and device type, and referring page.", "Analytics loads only after you choose \"Accept All\" in the cookie banner. If you choose \"Essential Only\", no analytics is loaded. You can change your choice at any time via \"Cookie Settings\" in the footer, and you can also block or delete cookies in your browser settings.", "We also keep our own record, without personal identifiers, that an outbound link to a given store was clicked, to calculate revenue and see which products are of interest."] },
        { h: "Preferences stored in your browser", p: ["Display preferences such as language and currency, and small technical items such as a poll vote, are stored in your browser (localStorage) and are not sent to us. Clearing the site's data in your browser removes them."] },
        { h: "Redirection to third-party stores", p: ["When you click \"Buy\" you leave this site for the store's own website (for example eBay, AliExpress or Amazon). That store's privacy policy applies there, and it is responsible for its cookies, payment and shipping. Affiliate links carry an identifier that lets the store credit the purchase to us."] },
        { h: "Sharing", p: ["We do not sell personal data. Aggregated analytics data is processed by the service providers named above under their own policies."] },
        { h: "Your rights and contact", p: [`For questions, or requests to access or delete data that relates to you, write to us at ${CONTACT_EMAIL}`, "We may update this policy from time to time. The latest date appears at the top of the page."] },
      ],
    },
  },
  terms: {
    he: {
      title: "תנאי שימוש",
      description: "Our Pet Path הוא פלטפורמת גילוי, השוואה והמלצה על מוצרים, ולא מוכר. התנאים והגבלת האחריות.",
      intro: "השימוש באתר מהווה הסכמה לתנאים אלה. אם אינכם מסכימים להם, אנא אל תשתמשו באתר.",
      sections: [
        { h: "מי אנחנו ומה האתר עושה", p: ["ourpetpath.com היא פלטפורמה לגילוי, השוואה והמלצה על מוצרים לחיות מחמד. אנחנו אינם מוכר, אינם מחזיקים מלאי, ואינם צד לעסקה בין הגולש לחנות."] },
        { h: "הרכישה מתבצעת בחנות", p: ["הרכישה, התשלום, המשלוח והשירות נעשים באתר החנות החיצונית (למשל eBay, AliExpress, Amazon) ובהתאם לתנאיה."] },
        { h: "הגבלת אחריות", p: ["אנחנו עושים מאמץ להציג מידע מדויק, אך האתר ניתן כמות שהוא (as is) ואיננו מתחייבים לדיוקו או לעדכניותו. המחירים, שערי המטבע, זמינות המלאי, המשלוח, המכס, מדיניות ההחזרות והאחריות נקבעים אך ורק על ידי החנות הצד השלישי. המחיר הסופי הוא תמיד זה שמופיע בקופה באתר החנות.", "בכפוף לדין, איננו אחראים לנזק ישיר או עקיף הנובע משימוש באתר, מהסתמכות על מידע בו, או מרכישה אצל חנות חיצונית."] },
        { h: "תוכן ומידע על מוצרים", p: ["תיאורי מוצרים ותמונות עשויים להגיע מהחנויות או מנגזרות שלהן, ועשויים להשתנות. מידע באתר, כולל מאמרים, אינו תחליף לייעוץ וטרינרי. בכל ספק לגבי בריאות חיית המחמד פנו לווטרינר."] },
        { h: "קניין רוחני וקישורים", p: ["התוכן המקורי באתר שייך לנו, ואין להעתיקו בלי רשות. שמות מסחריים וסימני מסחר שייכים לבעליהם. קישורים לאתרים חיצוניים אינם מהווים אישור לתוכנם."] },
        { h: "שינויים ודין חל", p: ["אנחנו רשאים לעדכן את התנאים בכל עת. על התנאים יחול הדין הישראלי.", `שאלות: ${CONTACT_EMAIL}`] },
      ],
    },
    en: {
      title: "Terms of Service",
      description: "Our Pet Path is a product discovery, comparison and recommendation platform, not a seller. Terms and limitation of liability.",
      intro: "By using this site you agree to these terms. If you do not agree, please do not use the site.",
      sections: [
        { h: "Who we are and what the site does", p: ["ourpetpath.com is a platform for discovering, comparing and getting recommendations on pet products. We are not a seller, we hold no inventory, and we are not a party to any transaction between you and a store."] },
        { h: "You buy from the store", p: ["Purchase, payment, shipping and service all take place on the third-party store's website (for example eBay, AliExpress, Amazon), under that store's terms."] },
        { h: "Limitation of liability and disclaimer", p: ["We try to show accurate information, but the site is provided \"as is\" and we do not guarantee that it is accurate or current. Final prices, currency rates, stock availability, shipping, customs, returns and warranties are determined solely by the third-party merchant. The final price is always the one shown at checkout on the store's website.", "To the extent permitted by law, we are not liable for direct or indirect damage arising from use of the site, reliance on information in it, or a purchase from a third-party store."] },
        { h: "Product content and information", p: ["Product descriptions and images may come from the stores or be derived from them, and may change. Information on the site, including articles, is not a substitute for veterinary advice. If you have any doubt about your pet's health, consult a veterinarian."] },
        { h: "Intellectual property and links", p: ["Original content on the site belongs to us and may not be copied without permission. Brand names and trademarks belong to their owners. Links to external sites are not an endorsement of their content."] },
        { h: "Changes and governing law", p: ["We may update these terms at any time. Israeli law governs these terms.", `Questions: ${CONTACT_EMAIL}`] },
      ],
    },
  },
  about: {
    he: {
      title: "אודות Our Pet Path",
      description: "מדריך מוקפד לאוהבי חיות מחמד שמחפשים מוצרים איכותיים, שימושיים ובעלי ביקורות טובות.",
      intro: "Our Pet Path הוא מדריך מוקפד לאוהבי חיות, כאלה שרוצים לקנות מוצר טוב בלי לבזבז שעות בחיפוש.",
      sections: [
        { h: "למה הקמנו את האתר", p: ["חיות המחמד שלנו הן חלק מהמשפחה, והבחירה במה שנותנים להן חשובה. הרשת מלאה במוצרים, ובקושי אפשר לדעת מה באמת שווה. רצינו מקום אחד בעברית שמרכז מוצרים טובים ומסביר אותם בבהירות."] },
        { h: "איך אנחנו בוחרים מוצרים", ul: ["שימושיות: האם המוצר פותר צורך אמיתי של חיה ובעליה.", "דירוגים וביקורות: מוצרים עם משוב טוב מקונים אמיתיים.", "תמורה למחיר: אנחנו משווים הצעות מכמה חנויות במקום אחד."] },
        { h: "איך האתר מתפרנס", p: ["האתר משתתף בתוכניות שותפים. כשרוכשים דרך הקישורים שלנו ייתכן שנקבל עמלה קטנה, ללא עלות נוספת לכם. פרטים מלאים בעמוד הגילוי הנאות."] },
        { h: "מה אנחנו לא", p: ["אנחנו לא חנות. את הרכישה משלימים באתר החנות עצמה. אנחנו גם לא תחליף לווטרינר."] },
        { h: "נשמח לשמוע מכם", p: [`הצעות למוצרים, תיקונים או שאלות: ${CONTACT_EMAIL}`] },
      ],
    },
    en: {
      title: "About Our Pet Path",
      description: "A curated guide for pet lovers looking for quality, useful and well-reviewed products.",
      intro: "Our Pet Path is a curated guide for pet lovers who want to buy something good without spending hours searching.",
      sections: [
        { h: "Why we built it", p: ["Our pets are family, and what we give them matters. The internet is full of products and it is hard to tell what is really worth it. We wanted one place that gathers good products and explains them clearly."] },
        { h: "How we choose products", ul: ["Usefulness: does the product solve a real need for the pet and its owner.", "Ratings and reviews: products with good feedback from real buyers.", "Value for money: we compare offers from several stores in one place."] },
        { h: "How the site earns money", p: ["The site participates in affiliate programs. If you buy through our links we may earn a small commission at no extra cost to you. Full details are on the Affiliate Disclosure page."] },
        { h: "What we are not", p: ["We are not a store. You complete the purchase on the store's own website. Nor are we a substitute for a veterinarian."] },
        { h: "We would love to hear from you", p: [`Product suggestions, corrections or questions: ${CONTACT_EMAIL}`] },
      ],
    },
  },
  accessibility: {
    he: {
      title: "הצהרת נגישות",
      description: "המחויבות שלנו לנגישות האתר, מה כבר נעשה, מגבלות ידועות ואיך לפנות אלינו.",
      intro: "אנחנו רוצים שכל אחד ואחת יוכלו להשתמש ב-Our Pet Path, כולל אנשים עם מוגבלות.",
      sections: [
        { h: "המחויבות שלנו", p: ["אנחנו שואפים להתאים את האתר להנחיות הנגישות WCAG 2.1 ברמה AA ולתקן הישראלי ת\"י 5568. הנגישות היא תהליך מתמשך ואנחנו משפרים אותה כל הזמן."] },
        { h: "פטור מהתאמות", p: ["ייתכן שהאתר פטור מחובת התאמות נגישות מסוימות לפי תקנות הנגישות בישראל, בהתאם למאפייני הפעילות והיקפה. גם במקרה כזה אנחנו עושים מאמץ לספק חוויה נגישה, ולא נסתמך על הפטור כדי להימנע מתיקון בעיה שדווחה לנו."] },
        { h: "מה כבר קיים", ul: ["מבנה כותרות ברור וניווט במקלדת.", "טקסט חלופי (alt) לתמונות מוצרים ותמונות תוכן.", "תוויות נגישות (aria-label) לכפתורים וללחצנים שמציגים אייקון בלבד.", "תמיכה בכיוון כתיבה מימין לשמאל ובעברית, וגם באנגלית בדפי המידע.", "גודל טקסט שמתאים להגדלה בדפדפן, ופריסה שמתאימה למכשירים ניידים."] },
        { h: "מגבלות ידועות", p: ["ייתכן שחלק מהתוכן, כמו תמונות ותיאורי מוצרים שמגיעים מחנויות חיצוניות, אינו נגיש במלואו. אנחנו לא שולטים באתרי החנויות שאליהם עוברים לרכישה. ייתכן גם שחלק מהדפים עוד לא נבדקו באופן מלא עם קוראי מסך."] },
        { h: "פנייה בנושא נגישות", p: [`נתקלתם בבעיה, או צריכים את המידע בדרך אחרת? כתבו לנו: ${CONTACT_EMAIL}. נשמח אם תציינו את כתובת הדף ואת הבעיה, ונשתדל לענות תוך כמה ימי עסקים.`] },
        { h: "עדכון אחרון", p: [`הצהרה זו עודכנה לאחרונה ב-${LEGAL_UPDATED}.`] },
      ],
    },
    en: {
      title: "Accessibility Statement",
      description: "Our commitment to website accessibility, what we have done, known limitations and how to contact us.",
      intro: "We want everyone, including people with disabilities, to be able to use Our Pet Path.",
      sections: [
        { h: "Our commitment", p: ["We aim to align the site with the WCAG 2.1 Level AA guidelines and the Israeli Standard 5568. Accessibility is an ongoing effort and we keep improving it."] },
        { h: "Exemption note", p: ["The site may be exempt from certain accessibility adjustment duties under Israeli accessibility regulations, depending on the nature and scale of the activity. Even so, we work to provide an accessible experience and will not rely on an exemption to avoid fixing a problem reported to us."] },
        { h: "What is already in place", ul: ["A clear heading structure and keyboard navigation.", "Alternative text (alt) for product and content images.", "Accessible labels (aria-label) for icon-only buttons and controls.", "Right-to-left layout and Hebrew, plus English on the information pages.", "Text that scales with browser zoom and a layout that fits mobile devices."] },
        { h: "Known limitations", p: ["Some content, such as images and product descriptions that come from third-party stores, may not be fully accessible. We do not control the store websites you are sent to when buying. Some pages may also not yet have been fully tested with screen readers."] },
        { h: "Contact us about accessibility", p: [`Found a problem, or need the information in another way? Write to us at ${CONTACT_EMAIL}. Please include the page address and the problem, and we will try to reply within a few business days.`] },
        { h: "Last updated", p: [`This statement was last updated on ${LEGAL_UPDATED}.`] },
      ],
    },
  },
};

export const CONTACT: Record<PageLang, { title: string; description: string; intro: string }> = {
  he: { title: "צור קשר", description: "אפשר לכתוב לנו הצעות, תיקונים ושאלות.", intro: "יש הצעה למוצר, תיקון או שאלה? נשמח לשמוע." },
  en: { title: "Contact", description: "Write to us with suggestions, corrections and questions.", intro: "Have a product suggestion, a correction or a question? We would love to hear from you." },
};

export const FAQ: Record<PageLang, { title: string; description: string; intro: string; items: FaqItem[] }> = {
  he: {
    title: "שאלות נפוצות",
    description: "איפה קונים, האם זה עולה יותר, מה לגבי מחירים ומשלוח, ואיך אנחנו בוחרים מוצרים.",
    intro: "תשובות קצרות לשאלות שקונים שואלים הכי הרבה.",
    items: [
      { q: "איפה קונים את המוצרים בפועל?", a: "אתם מועברים לאתר החנות הרשמית (למשל eBay, AliExpress או Amazon) ומשלימים שם את הרכישה בקופה. ב-Our Pet Path לא מבצעים רכישה ולא משלמים." },
      { q: "האם קנייה דרך Our Pet Path עולה לי יותר?", a: "לא. המחירים נשארים זהים. ייתכן שנקבל עמלה מהחנות, ללא עלות נוספת עבורכם." },
      { q: "האם המחירים והמרות המטבע באתר סופיים?", a: "המחירים המוצגים הם הערכה שהומרה לנוחותכם. המחיר הסופי מוצג תמיד בקופה באתר החנות, וייתכנו הבדלים בשער, במבצעים ובמיסים." },
      { q: "מה לגבי משלוח, מכס, החזרות ואחריות?", a: "כל אלה מטופלים ישירות על ידי החנות שבה ביצעתם את ההזמנה, ולפי התנאים שלה. כדאי לבדוק אותם בדף המוצר של החנות לפני התשלום." },
      { q: "איך אתם בוחרים אילו מוצרים להציג?", a: "אנחנו מלקטים מוצרים לפי שימושיות, דירוגים וכדאיות לחיות מחמד ולבעליהן. עמלה אינה קובעת מה מוצג." },
    ],
  },
  en: {
    title: "Frequently Asked Questions",
    description: "Where to buy, whether it costs more, prices and shipping, and how we choose products.",
    intro: "Short answers to the questions shoppers ask most.",
    items: [
      { q: "Where do I actually buy the products?", a: "You are redirected to the official third-party store (for example eBay, AliExpress or Amazon) and complete checkout there. You do not buy or pay on Our Pet Path." },
      { q: "Does buying through Our Pet Path cost me more?", a: "No. Prices stay the same. We may earn a commission from the store at no extra cost to you." },
      { q: "Are the prices and currency conversions on the site final?", a: "Displayed prices are estimates converted for convenience. The final price is always shown at checkout on the store's site, and rates, promotions and taxes may differ." },
      { q: "What about shipping, customs, returns and warranties?", a: "These are handled directly by the store where you placed the order, under its terms. Check them on the store's product page before you pay." },
      { q: "How do you choose which products to feature?", a: "We curate products based on utility, ratings and value for pets and pet owners. Commission does not decide what is shown." },
    ],
  },
};

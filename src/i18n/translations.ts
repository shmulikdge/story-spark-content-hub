export type Lang = 'he';

export interface Translation {
  // Nav
  nav: {
    home: string;
    shop: string;
    articles: string;
    community: string;
    academy: string;
    services: string;
    quiz: string;
    admin: string;
    search: string;
    searchPlaceholder: string;
    language: string;
    cart: string;
  };
  // Home
  home: {
    heroBadge: string;
    heroTitle: string;
    heroSubtitle: string;
    heroCta: string;
    heroCtaSecondary: string;
    shopByCategory: string;
    shopByCategorySub: string;
    featuredProducts: string;
    featuredProductsSub: string;
    viewAll: string;
    livePollTitle: string;
    livePollSubtitle: string;
    communityTitle: string;
    communitySub: string;
    communityCta: string;
    articlesTitle: string;
    articlesSub: string;
    academyTitle: string;
    academySub: string;
    academyCta: string;
    trustedBy: string;
    statsProducts: string;
    statsArticles: string;
    statsMembers: string;
    statsRating: string;
  };
  // Product
  product: {
    addToCart: string;
    viewDetails: string;
    buyNow: string;
    specifications: string;
    reviews: string;
    verifiedReview: string;
    basedOn: string;
    inStock: string;
    outOfStock: string;
    color: string;
    variant: string;
    dimensions: string;
    material: string;
    weight: string;
    model: string;
    affiliateLink: string;
    relatedProducts: string;
    quantity: string;
    description: string;
    rating: string;
    sortBy: string;
    sortPriceLow: string;
    sortPriceHigh: string;
    sortRating: string;
    sortNewest: string;
    filters: string;
    priceRange: string;
    clearFilters: string;
    results: string;
    noResults: string;
    tags: string;
    helpful: string;
    fastShipping: string;
    qualityGuaranteed: string;
    easyReturns: string;
  };
  // Articles
  articles: {
    readMore: string;
    readTime: string;
    minRead: string;
    curatorsTouch: string;
    backToArticles: string;
    shareArticle: string;
    relatedArticles: string;
    publishedOn: string;
    notFound: string;
  };
  // Community
  community: {
    title: string;
    subtitle: string;
    shareStory: string;
    submitStory: string;
    petName: string;
    ownerName: string;
    storyTitle: string;
    storyText: string;
    petType: string;
    imageUrl: string;
    submit: string;
    cancel: string;
    submitSuccess: string;
    recentShares: string;
    likes: string;
    like: string;
    petTypeDog: string;
    petTypeCat: string;
    petTypeRodent: string;
    petTypeFish: string;
    petTypeBird: string;
  };
  // Academy
  academy: {
    title: string;
    subtitle: string;
    watchNow: string;
    duration: string;
    level: string;
    beginner: string;
    intermediate: string;
    advanced: string;
    enrollCourse: string;
    coursesTitle: string;
    coursesSub: string;
  };
  // Services
  services: {
    title: string;
    subtitle: string;
    insurance: string;
    insuranceDesc: string;
    walking: string;
    walkingDesc: string;
    pension: string;
    pensionDesc: string;
    learnMore: string;
    getQuote: string;
    partnerBadge: string;
  };
  // Quiz
  quiz: {
    title: string;
    subtitle: string;
    step: string;
    of: string;
    next: string;
    back: string;
    finish: string;
    restart: string;
    resultsTitle: string;
    resultsSub: string;
    yourMatches: string;
    selectPet: string;
    selectNeeds: string;
    selectBudget: string;
    budgetLow: string;
    budgetMid: string;
    budgetHigh: string;
  };
  // Admin
  footer: {
    tagline: string;
    quickLinks: string;
    categories: string;
    support: string;
    about: string;
    contact: string;
    faq: string;
    shipping: string;
    returns: string;
    privacy: string;
    terms: string;
    follow: string;
    newsletter: string;
    newsletterSub: string;
    subscribe: string;
    emailPlaceholder: string;
    rights: string;
  };
  // Poll
  poll: {
    question: string;
    votes: string;
    totalVotes: string;
    thankYou: string;
    alreadyVoted: string;
  };
  // Misc
  misc: {
    loading: string;
    error: string;
    close: string;
    save: string;
    cancel: string;
    confirm: string;
    yes: string;
    no: string;
    allCategories: string;
    allPrices: string;
    allRatings: string;
    topRated: string;
    newest: string;
    popular: string;
    featured: string;
    trending: string;
    subcategories: string;
    menu: string;
  };
}

const he: Translation = {
  nav: {
    home: 'בית',
    shop: 'חנות',
    articles: 'מאמרים',
    community: 'קהילה',
    academy: 'אקדמיה',
    services: 'שירותים',
    quiz: 'שאלון',
    admin: 'מנהל',
    search: 'חיפוש',
    searchPlaceholder: 'חפש מוצרים, מאמרים, מדריכים...',
    language: 'שפה',
    cart: 'עגלה',
  },
  home: {
    heroBadge: 'נבחר על ידי מומחים, אהוב על ידי חיות מחמד',
    heroTitle: 'כל חיית מחמד ראויה למעלה ומעבר',
    heroSubtitle: 'גלו מוצרי פרימיום, מדריכי מומחים וקהילה של בעלי חיות מחמד נלהבים — הכל ביעד בוטיק אחד.',
    heroCta: 'חקרו את הבוטיק',
    heroCtaSecondary: 'התחילו את השאלון',
    shopByCategory: 'קנו לפי קטגוריה',
    shopByCategorySub: 'חמישה עולמות מובחרים של טיפול פרימיום',
    featuredProducts: 'מוצרים מומלצים',
    featuredProductsSub: 'מועדפים שנבחרו ידנית שהקהילה שלנו לא מפסיקה לדבר עליהם',
    viewAll: 'צפו בהכל',
    livePollTitle: 'איזה קטגוריה כדאי שנוסיף הבא?',
    livePollSubtitle: 'הצביעו למטה וראו תוצאות מתעדכנות בזמן אמת',
    communityTitle: 'מהקהילה שלנו',
    communitySub: 'חיות מחמד אמיתיות, סיפורים אמיתיים, שמחה אמיתית',
    communityCta: 'שתפו את הסיפור שלכם',
    articlesTitle: 'מדריכי מומחים ומאמרים',
    articlesSub: 'צלילות עמוקות ממומחי טיפול בחיות המחמד שלנו',
    academyTitle: 'אקדמיית וידאו',
    academySub: 'צפו, למדו ואמנו עם מדריכי הווידאו המובחרים שלנו',
    academyCta: 'כניסה לאקדמיה',
    trustedBy: 'מהימן על ידי אוהבי חיות מחמד בכל העולם',
    statsProducts: 'מוצרי פרימיום',
    statsArticles: 'מאמרי מומחים',
    statsMembers: 'חברי קהילה',
    statsRating: 'דירוג ממוצע',
  },
  product: {
    addToCart: 'הוסף לעגלה',
    viewDetails: 'צפה בפרטים',
    buyNow: 'קנה ב-AliExpress',
    specifications: 'מפרט טכני',
    reviews: 'ביקורות לקוחות',
    verifiedReview: 'רכישה מאומתת',
    basedOn: 'מבוסס על',
    inStock: 'במלאי',
    outOfStock: 'אזל',
    color: 'צבע',
    variant: 'דגם',
    dimensions: 'מידות',
    material: 'חומר',
    weight: 'משקל',
    model: 'דגם',
    affiliateLink: 'צפה ב-AliExpress',
    relatedProducts: 'אולי גם יעניין אתכם',
    quantity: 'כמות',
    description: 'תיאור',
    rating: 'דירוג',
    sortBy: 'מיין לפי',
    sortPriceLow: 'מחיר: מנמוך לגבוה',
    sortPriceHigh: 'מחיר: מגבוה לנמוך',
    sortRating: 'הכי מדורג',
    sortNewest: 'חדשים ביותר',
    filters: 'מסננים',
    priceRange: 'טווח מחיר',
    clearFilters: 'נקה מסננים',
    results: 'תוצאות',
    noResults: 'אין מוצרים התואמים למסננים שלך',
    tags: 'תגיות',
    helpful: 'מועיל',
    fastShipping: 'משלוח מהיר',
    qualityGuaranteed: 'אחריות איכות',
    easyReturns: 'החזרה קלה',
  },
  articles: {
    readMore: 'קרא עוד',
    readTime: '5 דקות קריאה',
    minRead: 'דקות קריאה',
    curatorsTouch: 'הנגיעה של האוצר',
    backToArticles: 'חזרה למאמרים',
    shareArticle: 'שתף',
    relatedArticles: 'מאמרים קשורים',
    publishedOn: 'פורסם ב',
    notFound: 'מאמר לא נמצא',
  },
  community: {
    title: 'פינת הקהילה',
    subtitle: 'שתפו את סיפור חיית המחמד שלכם וגלו אוהבי חיות מחמד אחרים',
    shareStory: 'שתפו את הסיפור שלכם',
    submitStory: 'שלחו את סיפור חיית המחמד',
    petName: 'שם חיית המחמד',
    ownerName: 'השם שלכם',
    storyTitle: 'כותרת הסיפור',
    storyText: 'ספרו לנו על חיית המחמד שלכם...',
    petType: 'סוג חיית מחמד',
    imageUrl: 'כתובת תמונה (אופציונלי)',
    submit: 'שלח סיפור',
    cancel: 'ביטול',
    submitSuccess: 'הסיפור שלכם שותף עם הקהילה!',
    recentShares: 'שיתופים אחרונים',
    likes: 'לייקים',
    like: 'אהבתי',
    petTypeDog: 'כלב',
    petTypeCat: 'חתול',
    petTypeRodent: 'מכרסם',
    petTypeFish: 'דג',
    petTypeBird: 'עוף',
  },
  academy: {
    title: 'אקדמיית וידאו',
    subtitle: 'מדריכי אילוף מקצועיים ומדריכי וידאו לכל הורה לחיית מחמד',
    watchNow: 'צפה עכשיו',
    duration: 'משך',
    level: 'רמה',
    beginner: 'מתחיל',
    intermediate: 'בינוני',
    advanced: 'מתקדם',
    enrollCourse: 'הרשמה חינם',
    coursesTitle: 'קורסים מומלצים',
    coursesSub: 'מסלולי למידה מובנים מבסיסי למתקדם',
  },
  services: {
    title: 'שירותי ביטוח ופנסיונים',
    subtitle: 'שותפי אפיליאט מהימנים לכל צורך של חיית המחמד שלכם',
    insurance: 'ביטוח בריאות לחיות מחמד',
    insuranceDesc: 'כיסוי מקיף לביקורים וטרינריים, מקרי חירום וטיפול תקינות מספקים מובילים.',
    walking: 'שירותי הליכת כלבים',
    walkingDesc: 'מטיילי כלבים מקצועיים עם בדיקת רקע, זמינים לפי דרישה בשכונה שלכם.',
    pension: 'פנסיונים ופנימיות לחיות מחמד',
    pensionDesc: 'מתקני פנימיות פרימיום עם פיקוח 24/7, מצלמות חיות וטיפול אישי.',
    learnMore: 'למידע נוסף',
    getQuote: 'קבלת הצעת מחיר',
    partnerBadge: 'שותף מהימן',
  },
  quiz: {
    title: 'שאלון התאמה אישית',
    subtitle: 'ענו על שלוש שאלות מהירות ונמצא עבורכם את המוצרים המושלמים',
    step: 'שלב',
    of: 'מתוך',
    next: 'הבא',
    back: 'חזור',
    finish: 'ראה את ההתאמות שלי',
    restart: 'התחל מחדש',
    resultsTitle: 'ההמלצות המותאמות שלכם',
    resultsSub: 'על בסיס התשובות שלכם, הנה הבחירות המובילות עבורכם',
    yourMatches: 'ההתאמות שלכם',
    selectPet: 'איזה סוג חיית מחמד יש לכם?',
    selectNeeds: 'מה אתם מחפשים?',
    selectBudget: 'מה התקציב שלכם?',
    budgetLow: 'תקציב ידידותי (מתחת ל-$25)',
    budgetMid: 'טווח בינוני ($25–$60)',
    budgetHigh: 'פרימיום ($60+)',
  },
  footer: {
    tagline: 'כל חיית מחמד ראויה למעלה ומעבר.',
    quickLinks: 'קישורים מהירים',
    categories: 'קטגוריות',
    support: 'תמיכה',
    about: 'אודות',
    contact: 'צור קשר',
    faq: 'שאלות נפוצות',
    shipping: 'מידע על משלוח',
    returns: 'החזרות',
    privacy: 'מדיניות פרטיות',
    terms: 'תנאי שימוש',
    follow: 'עקבו אחרינו',
    newsletter: 'הצטרפו לניוזלטר',
    newsletterSub: 'קבלו טיפים מובחרים לטיפול בחיות מחמד והצעות בלעדיות',
    subscribe: 'הרשמה',
    emailPlaceholder: 'your@email.com',
    rights: 'כל הזכויות שמורות.',
  },
  poll: {
    question: 'איזה קטגוריה כדאי שנוסיף הבא?',
    votes: 'קולות',
    totalVotes: 'סה"כ קולות',
    thankYou: 'תודה על ההצבעה!',
    alreadyVoted: 'כבר הצבעת',
  },
  misc: {
    loading: 'טוען...',
    error: 'משהו השתבש',
    close: 'סגור',
    save: 'שמור',
    cancel: 'ביטול',
    confirm: 'אישור',
    yes: 'כן',
    no: 'לא',
    allCategories: 'כל הקטגוריות',
    allPrices: 'כל המחירים',
    allRatings: 'כל הדירוגים',
    topRated: 'הכי מדורג',
    newest: 'חדשים',
    popular: 'פופולרי',
    featured: 'מומלצים',
    trending: 'טרנדי',
    subcategories: 'תת-קטגוריות',
    menu: 'תפריט',
  },
};

export const translations: Record<Lang, Translation> = { he };

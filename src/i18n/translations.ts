export type Lang = 'en' | 'he';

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
  // Categories
  categories: Record<string, string | Record<string, string>> & {
    bathGroomingSub: Record<string, string>;
    bedsFurnitureSub: Record<string, string>;
  };
  // Category labels (top-level only) — helper for safe access
  catLabel: (id: string) => string;
  subLabel: (catId: string, subKey: string) => string;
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
  admin: {
    title: string;
    login: string;
    pin: string;
    enterPin: string;
    wrongPin: string;
    logout: string;
    dashboard: string;
    inventory: string;
    addProduct: string;
    editProduct: string;
    deleteProduct: string;
    save: string;
    cancel: string;
    totalProducts: string;
    totalClicks: string;
    totalRevenue: string;
    affiliateLinks: string;
    productName: string;
    price: string;
    category: string;
    clicks: string;
    actions: string;
    name: string;
    description: string;
    imageUrl: string;
    affiliateUrl: string;
    rating: string;
    confirmDelete: string;
    searchProducts: string;
    filterByCategory: string;
    allCategoriesFilter: string;
    deleteSelected: string;
    selectAll: string;
    selected: string;
    confirmBulkDelete: string;
    noProductsFound: string;
    // Ingestion Hub
    ingestionHub: string;
    ingestionHubSub: string;
    ingestionTabCsv: string;
    ingestionTabLink: string;
    ingestionTabAi: string;
    // CSV
    csvTitle: string;
    csvSub: string;
    csvPaste: string;
    csvPasteHere: string;
    csvParse: string;
    csvParsedRows: string;
    csvMapColumns: string;
    csvSourceColumn: string;
    csvTargetField: string;
    csvPreview: string;
    csvImport: string;
    csvImporting: string;
    csvImported: string;
    csvParsingFile: string;
    csvUploadFile: string;
    csvClickToBrowse: string;
    csvOrPaste: string;
    csvSkip: string;
    csvNoData: string;
    csvRowsFound: string;
    csvSampleFormat: string;
    csvCategoryOverride: string;
    csvCategoryAuto: string;
    csvColorFilter: string;
    csvSizeFilter: string;
    csvAllColors: string;
    csvAllSizes: string;
    csvParseError: string;
    csvImportError: string;
    linkTargetCategory: string;
    linkManualTitle: string;
    linkManualPrice: string;
    linkManualImage: string;
    linkManualPrompt: string;
    linkScrapeFailed: string;
    // Link
    linkTitle: string;
    linkSub: string;
    linkInputPlaceholder: string;
    linkTransform: string;
    linkTrackingId: string;
    linkTrackingIdPlaceholder: string;
    linkResult: string;
    linkTransformed: string;
    linkAddProduct: string;
    linkInvalid: string;
    // AI Parser
    aiTitle: string;
    aiSub: string;
    aiInputPlaceholder: string;
    aiAnalyze: string;
    aiAnalyzing: string;
    aiResult: string;
    aiExtracted: string;
    aiConfidence: string;
    aiAddProduct: string;
    aiNoData: string;
    // Normalization
    normApplied: string;
    normFallbackTitle: string;
    normFallbackDesc: string;
    normFallbackSpecs: string;
    normMissing: string;
    normGenerated: string;
    normClean: string;
    // Affiliate Engine
    affiliateConfig: string;
    affiliateConfigSub: string;
    affiliatePlatform: string;
    affiliateTrackingId: string;
    affiliatePortalId: string;
    affiliateCampaignId: string;
    affiliateToolId: string;
    affiliateCustomId: string;
    affiliateSubId: string;
    affiliateRefParam: string;
    affiliateCustomTemplate: string;
    affiliateCustomTemplateHint: string;
    affiliateSave: string;
    affiliateSaved: string;
    affiliateNotConfigured: string;
    affiliateConfigured: string;
    affiliateActive: string;
    affiliateInactive: string;
    affiliateDetected: string;
    affiliateCleaned: string;
    affiliateProductId: string;
    affiliateTrackingApplied: string;
    affiliateNoTracking: string;
    affiliateUnsupported: string;
    affiliateUnsupportedHint: string;
    affiliateMonetized: string;
    affiliateView: string;
  };
  // Footer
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

const en: Translation = {
  nav: {
    home: 'Home',
    shop: 'Shop',
    articles: 'Articles',
    community: 'Community',
    academy: 'Academy',
    services: 'Services',
    quiz: 'Quiz',
    admin: 'Admin',
    search: 'Search',
    searchPlaceholder: 'Search products, articles, guides...',
    language: 'Language',
    cart: 'Cart',
  },
  categories: {
    'bath-grooming': 'Bath & Grooming',
    'beds-furniture': 'Beds & Furniture',
    bathGroomingSub: {
      bath: 'Bath',
      grooming: 'Grooming',
      drying: 'Drying',
      spa: 'Spa',
    },
    bedsFurnitureSub: {
      beds: 'Beds',
      mats: 'Mats & Pads',
      cooling: 'Cooling',
      houses: 'Houses & Caves',
      'car-seats': 'Car Seats',
      'stairs-ramps': 'Stairs & Ramps',
    },
  },
  catLabel: (id) => String((en.categories as Record<string, unknown>)[id] ?? id),
  subLabel: (catId, subKey) => {
    const subMap = (en.categories as Record<string, unknown>)[`${catId}Sub`] as Record<string, string> | undefined;
    return subMap?.[subKey] || subKey;
  },
  home: {
    heroBadge: 'Curated by experts, loved by pets',
    heroTitle: 'Where Every Pet Deserves the Extraordinary',
    heroSubtitle: 'Discover premium products, expert guides, and a community of passionate pet owners — all in one boutique destination.',
    heroCta: 'Explore the Boutique',
    heroCtaSecondary: 'Take the Matcher Quiz',
    shopByCategory: 'Shop by Category',
    shopByCategorySub: 'Five curated worlds of premium pet care',
    featuredProducts: 'Featured Products',
    featuredProductsSub: 'Hand-picked favorites our community can\'t stop talking about',
    viewAll: 'View all',
    livePollTitle: 'Which category should we add next?',
    livePollSubtitle: 'Vote below and see results update in real time',
    communityTitle: 'From Our Community',
    communitySub: 'Real pets, real stories, real joy',
    communityCta: 'Share your story',
    articlesTitle: 'Expert Guides & Articles',
    articlesSub: 'Deep dives from our resident pet care specialists',
    academyTitle: 'Video Academy',
    academySub: 'Watch, learn, and train with our curated video tutorials',
    academyCta: 'Enter the Academy',
    trustedBy: 'Trusted by pet lovers worldwide',
    statsProducts: 'Premium Products',
    statsArticles: 'Expert Articles',
    statsMembers: 'Community Members',
    statsRating: 'Average Rating',
  },
  product: {
    addToCart: 'Add to Cart',
    viewDetails: 'View Details',
    buyNow: 'Buy on AliExpress',
    specifications: 'Technical Specifications',
    reviews: 'Customer Reviews',
    verifiedReview: 'Verified Purchase',
    basedOn: 'Based on',
    inStock: 'In Stock',
    outOfStock: 'Out of Stock',
    color: 'Color',
    variant: 'Variant',
    dimensions: 'Dimensions',
    material: 'Material',
    weight: 'Weight',
    model: 'Model',
    affiliateLink: 'View on AliExpress',
    relatedProducts: 'You May Also Like',
    quantity: 'Quantity',
    description: 'Description',
    rating: 'Rating',
    sortBy: 'Sort by',
    sortPriceLow: 'Price: Low to High',
    sortPriceHigh: 'Price: High to Low',
    sortRating: 'Highest Rated',
    sortNewest: 'Newest Arrivals',
    filters: 'Filters',
    priceRange: 'Price Range',
    clearFilters: 'Clear Filters',
    results: 'results',
    noResults: 'No products match your filters',
    tags: 'Tags',
    helpful: 'Helpful',
    fastShipping: 'Fast Shipping',
    qualityGuaranteed: 'Quality Guaranteed',
    easyReturns: 'Easy Returns',
  },
  articles: {
    readMore: 'Read more',
    readTime: '5 min read',
    minRead: 'min read',
    curatorsTouch: "The Curator's Touch",
    backToArticles: 'Back to Articles',
    shareArticle: 'Share',
    relatedArticles: 'Related Articles',
    publishedOn: 'Published on',
    notFound: 'Article not found',
  },
  community: {
    title: 'Community Corner',
    subtitle: 'Share your pet\'s story and discover fellow pet lovers',
    shareStory: 'Share Your Story',
    submitStory: 'Submit Your Pet Story',
    petName: 'Pet Name',
    ownerName: 'Your Name',
    storyTitle: 'Story Title',
    storyText: 'Tell us about your pet...',
    petType: 'Pet Type',
    imageUrl: 'Image URL (optional)',
    submit: 'Submit Story',
    cancel: 'Cancel',
    submitSuccess: 'Your story has been shared with the community!',
    recentShares: 'Recent Community Shares',
    likes: 'likes',
    like: 'Like',
    petTypeDog: 'Dog',
    petTypeCat: 'Cat',
    petTypeRodent: 'Rodent',
    petTypeFish: 'Fish',
    petTypeBird: 'Bird',
  },
  academy: {
    title: 'Video Academy',
    subtitle: 'Professional training guides and video tutorials for every pet parent',
    watchNow: 'Watch Now',
    duration: 'Duration',
    level: 'Level',
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
    enrollCourse: 'Enroll Free',
    coursesTitle: 'Recommended Courses',
    coursesSub: 'Structured learning paths from basic to advanced',
  },
  services: {
    title: 'Partner Services',
    subtitle: 'Trusted affiliate partners for your pet\'s every need',
    insurance: 'Pet Health Insurance',
    insuranceDesc: 'Comprehensive coverage for vet visits, emergencies, and wellness care from top-rated providers.',
    walking: 'Dog Walking Services',
    walkingDesc: 'Professional, background-checked dog walkers available on-demand in your neighborhood.',
    pension: 'Pet Pensions & Boarding',
    pensionDesc: 'Premium boarding facilities with 24/7 supervision, live cams, and personalized care.',
    learnMore: 'Learn More',
    getQuote: 'Get a Free Quote',
    partnerBadge: 'Trusted Partner',
  },
  quiz: {
    title: 'Pet Matcher Quiz',
    subtitle: 'Answer three quick questions and we\'ll find your perfect products',
    step: 'Step',
    of: 'of',
    next: 'Next',
    back: 'Back',
    finish: 'See My Matches',
    restart: 'Start Over',
    resultsTitle: 'Your Tailored Recommendations',
    resultsSub: 'Based on your answers, here are our top picks for you',
    yourMatches: 'Your Matches',
    selectPet: 'What kind of pet do you have?',
    selectNeeds: 'What are you looking for?',
    selectBudget: 'What\'s your budget?',
    budgetLow: 'Budget-friendly (under $25)',
    budgetMid: 'Mid-range ($25–$60)',
    budgetHigh: 'Premium ($60+)',
  },
  admin: {
    title: 'Admin Dashboard',
    login: 'Admin Login',
    pin: 'PIN',
    enterPin: 'Enter admin PIN',
    wrongPin: 'Incorrect PIN. Try again.',
    logout: 'Logout',
    dashboard: 'Dashboard',
    inventory: 'Inventory',
    addProduct: 'Add Product',
    editProduct: 'Edit Product',
    deleteProduct: 'Delete',
    save: 'Save',
    cancel: 'Cancel',
    totalProducts: 'Total Products',
    totalClicks: 'Total Clicks',
    totalRevenue: 'Est. Revenue',
    affiliateLinks: 'Affiliate Links',
    productName: 'Product Name',
    price: 'Price',
    category: 'Category',
    clicks: 'Clicks',
    actions: 'Actions',
    name: 'Name',
    description: 'Description',
    imageUrl: 'Image URL',
    affiliateUrl: 'Affiliate URL',
    rating: 'Rating',
    confirmDelete: 'Delete this product?',
    searchProducts: 'Search products by name...',
    filterByCategory: 'Filter by category',
    allCategoriesFilter: 'All Categories',
    deleteSelected: 'Delete Selected',
    selectAll: 'Select All',
    selected: 'selected',
    confirmBulkDelete: 'Delete these products?',
    noProductsFound: 'No products found',
    // Ingestion Hub
    ingestionHub: 'Product Ingestion Hub',
    ingestionHubSub: 'Import products via CSV, affiliate links, or AI smart parser',
    ingestionTabCsv: 'CSV Import',
    ingestionTabLink: 'Link Transformer',
    ingestionTabAi: 'AI Smart Parser',
    // CSV
    csvTitle: 'Bulk CSV Import',
    csvSub: 'Paste spreadsheet data and map columns to our product schema',
    csvPaste: 'Paste CSV Data',
    csvPasteHere: 'Paste your CSV data here (tab or comma separated)...',
    csvParse: 'Parse CSV',
    csvParsedRows: 'Parsed Rows',
    csvMapColumns: 'Map Columns',
    csvSourceColumn: 'Source Column',
    csvTargetField: 'Target Field',
    csvPreview: 'Preview & Import',
    csvImport: 'Import Products',
    csvImporting: 'Importing',
    csvImported: 'products imported successfully',
    csvParsingFile: 'Parsing file...',
    csvUploadFile: 'Upload XLS, XLSX, or CSV file',
    csvClickToBrowse: 'Click to browse',
    csvOrPaste: 'or paste data',
    csvSkip: '— Skip —',
    csvNoData: 'No data to parse',
    csvRowsFound: 'rows found',
    csvSampleFormat: 'Sample: name,price,category,image,affiliateUrl,description',
    csvCategoryOverride: 'Category override (optional)',
    csvCategoryAuto: 'Auto-detect from file name',
    csvColorFilter: 'Color',
    csvSizeFilter: 'Size',
    csvAllColors: 'All Colors',
    csvAllSizes: 'All Sizes',
    csvParseError: 'Error parsing file. Please check format.',
    csvImportError: 'Error importing products. Please try again.',
    linkTargetCategory: 'Target Category',
    linkManualTitle: 'Product Title',
    linkManualPrice: 'Price',
    linkManualImage: 'Image URL',
    linkManualPrompt: 'Could not extract product details. Please fill in manually.',
    linkScrapeFailed: 'Could not extract data from this URL.',
    // Link
    linkTitle: 'Smart Affiliate Link Transformer',
    linkSub: 'Paste any AliExpress or Temu link to wrap with your tracking ID',
    linkInputPlaceholder: 'https://www.aliexpress.com/item/...',
    linkTransform: 'Transform Link',
    linkTrackingId: 'Your Tracking ID',
    linkTrackingIdPlaceholder: 'petboutique01',
    linkResult: 'Transformed Link',
    linkTransformed: 'Link transformed and product card generated',
    linkAddProduct: 'Add to Inventory',
    linkInvalid: 'Please enter a valid URL',
    // AI Parser
    aiTitle: 'AI-Powered Smart Parser',
    aiSub: 'Paste a product URL, raw text, or description — AI extracts structured data',
    aiInputPlaceholder: 'Paste a product URL or raw product description text...',
    aiAnalyze: 'Analyze with AI',
    aiAnalyzing: 'AI analyzing...',
    aiResult: 'AI Extraction Result',
    aiExtracted: 'fields extracted',
    aiConfidence: 'Confidence',
    aiAddProduct: 'Add to Inventory',
    aiNoData: 'No data to analyze',
    // Normalization
    normApplied: 'Data normalization applied',
    normFallbackTitle: 'Fallback title generated',
    normFallbackDesc: 'Fallback description generated',
    normFallbackSpecs: 'Fallback specs generated',
    normMissing: 'missing fields filled',
    normGenerated: 'auto-generated',
    normClean: 'All fields valid',
    // Affiliate Engine
    affiliateConfig: 'Affiliate Configuration',
    affiliateConfigSub: 'Configure tracking IDs for each supported platform',
    affiliatePlatform: 'Platform',
    affiliateTrackingId: 'Tracking ID',
    affiliatePortalId: 'Portal ID',
    affiliateCampaignId: 'Campaign ID',
    affiliateToolId: 'Tool ID',
    affiliateCustomId: 'Custom ID',
    affiliateSubId: 'Sub ID',
    affiliateRefParam: 'Referral Param',
    affiliateCustomTemplate: 'Custom URL Template',
    affiliateCustomTemplateHint: 'Use {url} for the product URL and {tracking_id} for your ID',
    affiliateSave: 'Save Configuration',
    affiliateSaved: 'Affiliate configuration saved',
    affiliateNotConfigured: 'Not configured',
    affiliateConfigured: 'Configured',
    affiliateActive: 'Active',
    affiliateInactive: 'Inactive',
    affiliateDetected: 'Platform detected',
    affiliateCleaned: 'URL cleaned',
    affiliateProductId: 'Product ID',
    affiliateTrackingApplied: 'Tracking applied',
    affiliateNoTracking: 'No tracking ID set — commission may be lost',
    affiliateUnsupported: 'Unsupported domain',
    affiliateUnsupportedHint: 'Custom template will be used',
    affiliateMonetized: 'Link monetized',
    affiliateView: 'Affiliate Config',
  },
  footer: {
    tagline: 'Where every pet deserves the extraordinary.',
    quickLinks: 'Quick Links',
    categories: 'Categories',
    support: 'Support',
    about: 'About Us',
    contact: 'Contact',
    faq: 'FAQ',
    shipping: 'Shipping Info',
    returns: 'Returns',
    privacy: 'Privacy Policy',
    terms: 'Terms of Service',
    follow: 'Follow Us',
    newsletter: 'Join Our Newsletter',
    newsletterSub: 'Get curated pet care tips and exclusive offers',
    subscribe: 'Subscribe',
    emailPlaceholder: 'your@email.com',
    rights: 'All rights reserved.',
  },
  poll: {
    question: 'Which category should we add next?',
    votes: 'votes',
    totalVotes: 'Total Votes',
    thankYou: 'Thanks for voting!',
    alreadyVoted: 'You\'ve already voted',
  },
  misc: {
    loading: 'Loading...',
    error: 'Something went wrong',
    close: 'Close',
    save: 'Save',
    cancel: 'Cancel',
    confirm: 'Confirm',
    yes: 'Yes',
    no: 'No',
    allCategories: 'All Categories',
    allPrices: 'All Prices',
    allRatings: 'All Ratings',
    topRated: 'Top Rated',
    newest: 'Newest',
    popular: 'Popular',
    featured: 'Featured',
    trending: 'Trending',
    subcategories: 'subcategories',
    menu: 'Menu',
  },
};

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
  categories: {
    'bath-grooming': 'אמבטיה וטיפוח',
    'beds-furniture': 'מיטות וריהוט',
    bathGroomingSub: {
      bath: 'אמבטיה',
      grooming: 'טיפוח',
      drying: 'ייבוש',
      spa: 'ספא',
    },
    bedsFurnitureSub: {
      beds: 'מיטות',
      mats: 'מזרנים ופדים',
      cooling: 'קירור',
      houses: 'בתים ומערות',
      'car-seats': 'מושבי רכב',
      'stairs-ramps': 'מדרגות ורמפות',
    },
  },
  catLabel: (id) => String((he.categories as Record<string, unknown>)[id] ?? id),
  subLabel: (catId, subKey) => {
    const subMap = (he.categories as Record<string, unknown>)[`${catId}Sub`] as Record<string, string> | undefined;
    return subMap?.[subKey] || subKey;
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
  admin: {
    title: 'לוח בקרה למנהל',
    login: 'כניסת מנהל',
    pin: 'PIN',
    enterPin: 'הזן PIN מנהל',
    wrongPin: 'PIN שגוי. נסה שוב.',
    logout: 'התנתק',
    dashboard: 'לוח בקרה',
    inventory: 'מלאי',
    addProduct: 'הוסף מוצר',
    editProduct: 'ערוך מוצר',
    deleteProduct: 'מחק',
    save: 'שמור',
    cancel: 'ביטול',
    totalProducts: 'סה"כ מוצרים',
    totalClicks: 'סה"כ קליקים',
    totalRevenue: 'הכנסה מוערכת',
    affiliateLinks: 'קישורי אפיליאט',
    productName: 'שם מוצר',
    price: 'מחיר',
    category: 'קטגוריה',
    clicks: 'קליקים',
    actions: 'פעולות',
    name: 'שם',
    description: 'תיאור',
    imageUrl: 'כתובת תמונה',
    affiliateUrl: 'כתובת אפיליאט',
    rating: 'דירוג',
    confirmDelete: 'למחוק מוצר זה?',
    searchProducts: 'חפש מוצרים לפי שם...',
    filterByCategory: 'סינון לפי קטגוריה',
    allCategoriesFilter: 'כל הקטגוריות',
    deleteSelected: 'מחק מסומנים',
    selectAll: 'בחר הכל',
    selected: 'נבחרו',
    confirmBulkDelete: 'למחוק מוצרים אלו?',
    noProductsFound: 'לא נמצאו מוצרים',
    // Ingestion Hub
    ingestionHub: 'מרכז ייבוא מוצרים',
    ingestionHubSub: 'ייבוא מוצרים באמצעות CSV, קישורי אפיליאט או מנתח חכם AI',
    ingestionTabCsv: 'ייבוא CSV',
    ingestionTabLink: 'ממיר קישורים',
    ingestionTabAi: 'מנתח חכם AI',
    // CSV
    csvTitle: 'ייבוא CSV כמותי',
    csvSub: 'הדביקו נתוני גיליון ומפו עמודות לסכמת המוצרים שלנו',
    csvPaste: 'הדביקו נתוני CSV',
    csvPasteHere: 'הדביקו נתוני CSV כאן (מופרד בטאב או פסיק)...',
    csvParse: 'נתח CSV',
    csvParsedRows: 'שורות שנותחו',
    csvMapColumns: 'מיפוי עמודות',
    csvSourceColumn: 'עמודת מקור',
    csvTargetField: 'שדה יעד',
    csvPreview: 'תצוגה מקדימה וייבוא',
    csvImport: 'ייבוא מוצרים',
    csvImporting: 'מייבא',
    csvImported: 'מוצרים יובאו בהצלחה',
    csvParsingFile: 'מנתח קובץ...',
    csvUploadFile: 'העלו קובץ XLS, XLSX או CSV',
    csvClickToBrowse: 'לחצו לבחירה',
    csvOrPaste: 'או הדביקו נתונים',
    csvSkip: '— דלג —',
    csvNoData: 'אין נתונים לניתוח',
    csvRowsFound: 'שורות נמצאו',
    csvSampleFormat: 'דוגמה: name,price,category,image,affiliateUrl,description',
    csvCategoryOverride: 'עקיפת קטגוריה (אופציונלי)',
    csvCategoryAuto: 'זיהוי אוטומטי משם הקובץ',
    csvColorFilter: 'צבע',
    csvSizeFilter: 'מידה',
    csvAllColors: 'כל הצבעים',
    csvAllSizes: 'כל המידות',
    csvParseError: 'שגיאה בניתוח הקובץ. אנא בדוק את הפורמט.',
    csvImportError: 'שגיאה בייבוא מוצרים. אנא נסה שוב.',
    linkTargetCategory: 'קטגוריה יעד',
    linkManualTitle: 'שם המוצר',
    linkManualPrice: 'מחיר',
    linkManualImage: 'כתובת תמונה',
    linkManualPrompt: 'לא ניתן לחלץ פרטי מוצר. אנא מלא ידנית.',
    linkScrapeFailed: 'לא ניתן לחלץ נתונים מכתובת זו.',
    // Link
    linkTitle: 'ממיר קישורי אפיליאט חכם',
    linkSub: 'הדביקו כל קישור AliExpress או Temu להוספת מזהה מעקב',
    linkInputPlaceholder: 'https://www.aliexpress.com/item/...',
    linkTransform: 'המר קישור',
    linkTrackingId: 'מזהה המעקב שלך',
    linkTrackingIdPlaceholder: 'petboutique01',
    linkResult: 'קישור מומר',
    linkTransformed: 'הקישור הומר וכרטיס מוצר נוצר',
    linkAddProduct: 'הוסף למלאי',
    linkInvalid: 'נא להזין כתובת URL תקינה',
    // AI Parser
    aiTitle: 'מנתח חכם מופעל AI',
    aiSub: 'הדביקו כתובת מוצר, טקסט גולמי או תיאור — AI מחלץ נתונים מובנים',
    aiInputPlaceholder: 'הדביקו כתובת מוצר או טקסט תיאור מוצר גולמי...',
    aiAnalyze: 'נתח עם AI',
    aiAnalyzing: 'AI מנתח...',
    aiResult: 'תוצאת חילוץ AI',
    aiExtracted: 'שדות חולצו',
    aiConfidence: 'ביטחון',
    aiAddProduct: 'הוסף למלאי',
    aiNoData: 'אין נתונים לניתוח',
    // Normalization
    normApplied: 'נורמליזציית נתונים הוחלה',
    normFallbackTitle: 'כותרת חלופית נוצרה',
    normFallbackDesc: 'תיאור חלופי נוצר',
    normFallbackSpecs: 'מפרט חלופי נוצר',
    normMissing: 'שדות חסרים מולאו',
    normGenerated: 'נוצר אוטומטית',
    normClean: 'כל השדות תקינים',
    // Affiliate Engine
    affiliateConfig: 'הגדרות אפיליאט',
    affiliateConfigSub: 'הגדרת מזהי מעקב לכל פלטפורמה נתמכת',
    affiliatePlatform: 'פלטפורמה',
    affiliateTrackingId: 'מזהה מעקב',
    affiliatePortalId: 'מזהה פורטל',
    affiliateCampaignId: 'מזהה קמפיין',
    affiliateToolId: 'מזהה כלי',
    affiliateCustomId: 'מזהה מותאם',
    affiliateSubId: 'מזהה משנה',
    affiliateRefParam: 'פרמטר הפניה',
    affiliateCustomTemplate: 'תבנית URL מותאמת',
    affiliateCustomTemplateHint: 'השתמשו ב-{url} לכתובת המוצר וב-{tracking_id} למזהה שלכם',
    affiliateSave: 'שמור הגדרות',
    affiliateSaved: 'הגדרות אפיליאט נשמרו',
    affiliateNotConfigured: 'לא מוגדר',
    affiliateConfigured: 'מוגדר',
    affiliateActive: 'פעיל',
    affiliateInactive: 'לא פעיל',
    affiliateDetected: 'פלטפורמה זוהתה',
    affiliateCleaned: 'כתובת נוקתה',
    affiliateProductId: 'מזהה מוצר',
    affiliateTrackingApplied: 'מעקב הוחל',
    affiliateNoTracking: 'לא הוגדר מזהה מעקב — עמלה עלולה ללכת לאיבוד',
    affiliateUnsupported: 'דומיין לא נתמך',
    affiliateUnsupportedHint: 'תבנית מותאמת תשמש',
    affiliateMonetized: 'קישור מומש',
    affiliateView: 'הגדרות אפיליאט',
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

export const translations: Record<Lang, Translation> = { en, he };

import type { Article } from '@/types';
import { dogArticles } from './dogArticles';

export const articles: Article[] = [
  {
    id: 'a1',
    title: 'The Complete Guide to Canine Nutrition: From Puppy to Senior',
    titleHe: 'המדריך המלא לתזונת כלבים: מגור ועד בכיר',
    excerpt: 'Everything you need to know about feeding your dog at every life stage — protein ratios, allergy management, and the truth about grain-free diets.',
    excerptHe: 'כל מה שצריך לדעת על האכלת כלבכם בכל שלב חיים — יחסי חלבון, ניהול אלרגיות והאמת על דיאטות ללא דגנים.',
    author: 'Dr. Miriam Hadad, DVM',
    date: '2025-07-15',
    readTime: 5,
    category: 'dogs',
    image: 'https://images.pexels.com/photos/8434637/pexels-photo-8434637.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    content: [
      {
        heading: 'Understanding the Basics: What Your Dog Actually Needs',
        headingHe: 'הבנת הבסיס: מה כלבכם באמת צריך',
        body: 'A dog\'s nutritional needs change dramatically across life stages. Puppies require 22-28% protein for healthy growth, while adult dogs thrive on 18-25%. The key is understanding that "more protein" isn\'t always better — the source and bioavailability matter far more than the raw percentage on the bag. Look for whole animal proteins (chicken, salmon, lamb) listed as the first ingredient, not vague terms like "meat meal" or "animal by-product."',
        bodyHe: 'צרכי התזונה של כלב משתנים באופן דרמטי לאורך שלבי החיים. גורים דורשים 22-28% חלבון לצמיחה בריאה, בעוד כלבים בוגרים משגשגים על 18-25%. המפתח הוא להבין ש"יותר חלבון" לא תמיד טוב יותר — המקור והזמינות הביולוגית חשובים הרבה יותר מהאחוז הגולמי על השק. חפשו חלבונים מבעלי חיים שלמים (עוף, סלמון, כבש) המופיעים כמרכיב הראשון, לא מונחים מעורפלים כמו "ארוחת בשר" או "תוצר לוואי מן החי".',
      },
      {
        heading: 'The Grain-Free Debate: What the Science Says',
        headingHe: 'ויכוח הללא-דגנים: מה המדע אומר',
        body: 'The FDA\'s ongoing investigation into dilated cardiomyopathy (DCM) and grain-free diets has caused rightful concern. The issue isn\'t grains themselves — it\'s the legumes (peas, lentils, chickpeas) used to replace them, which may interfere with taurine absorption. If your dog has a confirmed grain allergy (rare — only about 10% of food allergies are grain-related), work with a veterinary nutritionist. For most dogs, high-quality grains like brown rice and oats are perfectly healthy and provide essential fiber.',
        bodyHe: 'חקירת ה-FDA המתמשכת לקרדיומיופתיה מורחבת (DCM) ודיאטות ללא דגנים עוררה דאגה מוצדקת. הבעיה אינה הדגנים עצמם — אלא הקטניות (אפונה, עדשים, גרגרי נכס) המשמשות להחלפתם, שעלולות להפריע לספיגת טאורין. אם לכלבכם יש אלרגיית דגנים מאומתת (נדיר — רק כ-10% מאלרגיות מזון קשורות לדגנים), עבדו עם תזונאי וטרינרי. לרוב הכלבים, דגנים איכותיים כמו אורז חום ושיבולת שועל בריאים לחלוטין ומספקים סיבים חיוניים.',
      },
      {
        heading: 'Reading Labels Like a Pro',
        headingHe: 'קריאת תוויות כמו מקצוען',
        body: 'Pet food labels follow AAFCO guidelines, but that doesn\'t mean they\'re transparent. "Chicken Recipe" needs only 3% chicken. "With Chicken" needs 3%. "Chicken Dinner" needs 25%. "Chicken" as the first ingredient means the food is weighed with moisture included — dry kibble removes water, so the actual protein content may be lower than it appears. The trick: look for the AAFCO nutritional adequacy statement. "Complete and balanced for all life stages" means it meets minimum requirements. "Formulated to meet" is lesser than "animal feeding tests."',
        bodyHe: 'תוויות מזון לחיות מחמד עוקבות אחר הנחיות AAFCO, אך זה לא אומר שהן שקופות. "מתכון עוף" דורש רק 3% עוף. "עם עוף" דורש 3%. "ארוחת עוף" דורש 25%. "עוף" כמרכיב ראשון פירושו שהמזון נשקל עם לחות — קיבול יבש מסיר מים, כך שתכולת החלבון בפועל עשויה להיות נמוכה ממה שנראה. הטריק: חפשו את הצהרת הנאותות התזונתית של AAFCO. "שלם ומאוזן לכל שלבי החיים" פירושו שעומד בדרישות המינימום. "נוסח לעמידה" נחות מ"ניסויי האכלה".',
        isCuratorsTouch: true,
      },
      {
        heading: 'Transitioning Foods Without the Tummy Trouble',
        headingHe: 'החלפת מזון ללא בעיות בטן',
        body: 'Always transition over 7-10 days: 25% new food for days 1-3, 50% for days 4-6, 75% for days 7-8, then 100%. If you see loose stools, slow down. Probiotics can help — a plain, unsweetened yogurt with live cultures (1 tsp per 10kg) works, or use a veterinary probiotic supplement. Never switch a sensitive dog\'s food "cold turkey" — the gut microbiome needs time to adapt to new protein and carbohydrate sources.',
        bodyHe: 'תמיד עברו במשך 7-10 ימים: 25% מזון חדש לימים 1-3, 50% לימים 4-6, 75% לימים 7-8, ואז 100%. אם אתם רואים צואה רופפת, האטו. פרוביוטיקה יכולה לעזור — יוגורט פשוט לא ממותק עם תרביות חיות (1 כפית ל-10 ק"ג) עובד, או השתמשו בתוסף פרוביוטי וטרינרי. לעולם אל תחליפו מזון של כלב רגיש "בבת אחת" — מיקרוביום המעיים צריך זמן להסתגל למקורות חלבון ופחמימות חדשים.',
      },
      {
        heading: 'Senior Dogs: When to Adjust',
        headingHe: 'כלבים בכירים: מתי להתאים',
        body: 'Around age 7 (sooner for large breeds), consider a senior formula. Look for added glucosamine and chondroitin for joints, L-carnitine for metabolism support, and slightly reduced calories if activity drops. However, don\'t automatically switch to "senior" food — many active 10-year-olds still need standard adult nutrition. Let your dog\'s body condition, energy, and vet recommendations guide you, not the calendar.',
        bodyHe: 'בסביבות גיל 7 (מוקדם יותר לגזעים גדולים), שקלו פורמולת בכירים. חפשו גלוקוזמין וכונדרואיטין נוספים למפרקים, L-קרניטין לתמיכה מטבולית, וקלוריות מופחתות מעט אם הפעילות יורדת. עם זאת, אל תעברו אוטומטית למזון "בכיר" — כלבים פעילים רבים בני 10 עדיין זקוקים לתזונת בוגר רגילה. תנו למצב הגוף, האנרגיה והמלצות הוטרינר של כלבכם להנחות אתכם, לא ליומן.',
      },
    ],
  },
  {
    id: 'a2',
    title: 'Decoding Cat Behavior: Why Your Cat Does What They Do',
    titleHe: 'פענוח התנהגות חתולים: למה החתול שלכם עושה מה שהוא עושה',
    excerpt: 'From midnight zoomies to the slow blink — understand the science behind your cat\'s most puzzling behaviors and what they really mean.',
    excerptHe: 'מריצות חצות ועד המצמוץ האיטי — הבינו את המדע מאחורי ההתנהגויות המבלבלות ביותר של חתולכם ומה הן באמת אומרות.',
    author: 'Dr. Rachel Cohen, Feline Behaviorist',
    date: '2025-07-08',
    readTime: 5,
    category: 'cats',
    image: 'https://images.pexels.com/photos/220876/pexels-photo-220876.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    content: [
      {
        heading: 'The Midnight Zoomies: It\'s Not Random',
        headingHe: 'מריצות החצות: זה לא מקרי',
        body: 'Those 3 AM sprints aren\'t your cat being naughty — they\'re the expression of a crepuscular hunter\'s natural rhythm. Cats are most active at dawn and dusk, when their prey is active. In the wild, this energy goes toward hunting. In your apartment, it goes toward... your ankles. Solution: a structured play session with a wand toy for 15 minutes before bed, followed immediately by food. This mimics the hunt-eat-groom-sleep cycle and satisfies the instinct.',
        bodyHe: 'הריצות הליליות האלה ב-3 לפנות בוקר אינן חתולכם משתולל — הן ביטוי של קצב הצייד הקרפוסקולרי הטבעי. חתולים פעילים ביותר בשחר ובין ערביים, כשהטרף שלהם פעיל. בטבע, האנרגיה הזו הולכת לציד. בדירה שלכם, היא הולכת ל... הקרסולים שלכם. פתרון: מפגש משחק מובנה עם צעצוע שרביט למשך 15 דקות לפני השינה, ומיד אחריו אוכל. זה מחקה את מחזור ציד-אכילה-טיפוח-שינה ומספק את הדחף.',
      },
      {
        heading: 'The Slow Blink: A Feline "I Love You"',
        headingHe: 'המצמוץ האיטי: "אני אוהב אותך" בשפת החתולים',
        body: 'When your cat looks at you and slowly closes both eyes, they\'re demonstrating the ultimate feline trust signal. In cat language, closing eyes in front of another creature means "I\'m vulnerable to you and I trust you not to attack." Return the slow blink — you\'ll likely get one back. This is the closest thing to "I love you" in the cat communication repertoire.',
        bodyHe: 'כשחתולכם מביט בכם וסוגר לאט את שתי העיניים, הוא מפגין את אות האמון החתולי העליון. בשפת חתולים, סגירת עיניים מול יצור אחר פירושה "אני פגיע בפניך ואני סומע עליך שלא תתקוף." החזירו את המצמוץ האיטי — סביר שתקבלו אחד בחזרה. זה הדבר הקרוב ביותר ל"אני אוהב אותך" ברפרטואר התקשורת החתולי.',
        isCuratorsTouch: true,
      },
      {
        heading: 'Why Cats Knead (and Why It Hurts)',
        headingHe: 'למה חתולים לשים (ולמה זה כואב)',
        body: 'Kneading — or "making biscuits" — is a leftover behavior from kittenhood. Nursing kittens knead their mother\'s belly to stimulate milk flow. Adult cats knead when they feel safe and content, reverting to a kitten-like state of comfort. The claws come out because kneading involves gripping and releasing. If it\'s painful, keep their nails trimmed or place a thick blanket between you. Never punish kneading — it\'s a profound compliment.',
        bodyHe: 'לישה — או "הכנת עוגיות" — היא התנהגות שנותרה מגיל הגור. גורים יונקים לשים את בטן אמם כדי לעורר זרימת חלב. חתולים בוגרים לשים כשהם מרגישים בטוחים ומרוצים, חוזרים למצב נוחות דמוי-גור. הטפרים יוצאים כי לישה כוללת אחיזה ושחרור. אם זה כואב, שמרו על טפריהם מקוצצים או הניחו שמיכה עבה ביניכם. לעולם אל תענישו לישה — זוהי מחמאה עמוקה.',
      },
      {
        heading: 'The Scratching Dilemma: Redirect, Don\'t Punish',
        headingHe: 'דילמת השריטה: הפנו מחדש, אל תענישו',
        body: 'Cats don\'t scratch your sofa to spite you — they\'re marking territory (paw pads have scent glands), removing dead nail sheaths, and stretching their backs. The solution is providing better alternatives: tall, sturdy scratching posts placed directly next to the furniture they\'ve been targeting. Sisal rope posts outperform carpet ones. Catnip on a new post helps them transfer. Punishing scratching just teaches them to do it when you\'re not looking.',
        bodyHe: 'חתולים לא שורטים את הספה שלכם כדי להקניט אתכם — הם מסמנים טריטוריה (לפדי הכפות יש בלוטות ריח), מסירים נדני ציפורניים מתים ומותחים את הגב. הפתרון הוא לספק חלופות טובות יותר: עמודי שריטה גבוהים ויציבים המונחים מיד ליד הרהיט שהם פגעו בו. עמודי חבל סיסל עולים על אלה מקרפט. קטניפ על עמוד חדש עוזר להעביר. ענישת שריטה רק מלמדת אותם לעשות זאת כשאתם לא מסתכלים.',
      },
      {
        heading: 'Reading the Tail: A Cat\'s Mood Barometer',
        headingHe: 'קריאת הזנב: מד מצב הרוח של החתול',
        body: 'A straight-up tail with a curled tip means "I\'m happy to see you." A puffed tail means "I\'m terrified." A low, swishing tail means "I\'m annoyed — back off." A thrashing tail means "I\'m about to bite or scratch." Learning to read these signals prevents most "unprovoked" attacks. Cats almost always warn before they strike — we just don\'t listen.',
        bodyHe: 'זנב זקוף עם קצה מסולסל פירושו "אני שמח לראות אותך." זנב נפוח פירושו "אני מבועת." זנב נמוך מתנופף פירושו "אני מרוגז — תתרחק." זנב חובט פירושו "אני עומד לנשוך או לשרוט." לימוד קריאת האותות האלה מונע את רוב ההתקפות "חסרות ההתגרות". חתולים כמעט תמיד מזהירים לפני שהם תוקפים — פשוט לא מקשיבים להם.',
      },
    ],
  },
  {
    id: 'a3',
    title: 'Setting Up the Perfect Aquarium: A Beginner\'s Blueprint',
    titleHe: 'הקמת אקווריום מושלם: מפת למתחילים',
    excerpt: 'From tank selection to the nitrogen cycle, this step-by-step guide takes you from empty glass to thriving underwater ecosystem.',
    excerptHe: 'מבחירת המכל ועד מחזור החנקן, מדריך שלב אחר שלב לוקח אתכם מזכוכית ריקה למערכת אקולוגית תת-ימית משגשגת.',
    author: 'Avi Mizrahi, Aquascaping Specialist',
    date: '2025-06-28',
    readTime: 5,
    category: 'fish',
    image: 'https://images.pexels.com/photos/29848116/pexels-photo-29848116.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    content: [
      {
        heading: 'Choosing the Right Tank: Bigger Isn\'t Harder',
        headingHe: 'בחירת המכל הנכון: גדול זה לא קשה יותר',
        body: 'Counterintuitively, larger tanks are easier to maintain. A 75-liter tank is more stable than a 20-liter one because the larger water volume dilutes toxins and slows temperature swings. For beginners, I recommend a 60-120 liter rectangular tank. Avoid tall, narrow shapes — fish swim horizontally, and surface area matters more for oxygen exchange than volume.',
        bodyHe: 'באופן מנוגד לאינטואיציה, מכלים גדולים יותר קלים יותר לתחזוקה. מכל בן 75 ליטר יציב יותר ממכל בן 20 ליטר כי נפח המים הגדול יותר מדלל רעלים ומאט תנודות טמפרטורה. למתחילים, אני ממליץ על מכל מלבני בן 60-120 ליטר. המנעו מצורות גבוהות וצרות — דגים שוחים אופקית, ושטח פני השטח חשוב יותר לחילוף חמצן מנפח.',
      },
      {
        heading: 'The Nitrogen Cycle: Patience Saves Fish Lives',
        headingHe: 'מחזור החנקן: סבלנות מצילה חיי דגים',
        body: 'Before adding any fish, your tank must complete the nitrogen cycle: fish waste produces ammonia (toxic), bacteria convert it to nitrite (also toxic), then other bacteria convert it to nitrate (less harmful, removed by water changes). This process takes 4-6 weeks. Use a liquid test kit (not strips) and wait until ammonia = 0, nitrite = 0, and nitrate < 40ppm. Adding fish before cycling is the #1 beginner mistake and causes "new tank syndrome."',
        bodyHe: 'לפני הוספת דגים כלשהם, המכל שלכם חייב להשלים את מחזור החנקן: פסולת דגים מייצרת אמוניה (רעיל), חיידקים ממירים אותה לניטריט (גם רעיל), ואז חיידקים אחרים ממירים לניטראט (פחות מזיק, מוסר בחילופי מים). תהליך זה אורך 4-6 שבועות. השתמשו בערכת בדיקה נוזלית (לא רצועות) וחכו עד שאמוניה = 0, ניטריט = 0, וניטראט < 40ppm. הוספת דגים לפני סיום המחזור היא טעות המתחילים מספר 1 וגורמת ל"תסמונת מכל חדש".',
        isCuratorsTouch: true,
      },
      {
        heading: 'Substrate, Plants, and Hardscape',
        headingHe: 'תשתית, צמחים ועיצוב קשה',
        body: 'Use 3-5 cm of aquarium-safe gravel or sand (avoid painted or sharp types). Live plants are worth the effort — they absorb nitrates, provide hiding spots, and make the tank look natural. Start with hardy species: Java Fern, Anubias, and Amazon Sword. For hardscape, use dragon stone or spider wood (boil before adding). Avoid limestone unless you keep African cichlids — it raises pH.',
        bodyHe: 'השתמשו ב-3-5 ס"מ של חצץ או חול בטוח לאקווריום (המנעו מסוגים צבעוניים או חדים). צמחים חיים שווים את המאמץ — הם סופגים ניטראטים, מספקים מקומות מחבוא וגורמים למכל להיראות טבעי. התחילו עם מינים עמידים: ג\'אווה פרן, אנוביאס ואמזון סוורד. לעיצוב קשה, השתמשו באבן דרגון או עץ עכביש (הרתיחו לפני הוספה). המנעו מאבן גיר אלא אם אתם מגדלים אמנוניות אפריקאיות — היא מעלה pH.',
      },
      {
        heading: 'Stocking: The Golden Rule',
        headingHe: 'אכלוס: הכלל המוזהב',
        body: 'The old "1 inch of fish per gallon" rule is outdated and dangerous. A better guideline: 1 cm of adult fish length per 4 liters of water, accounting for the fish\'s full-grown size, not the size you buy. Research each species\' adult size, temperament, and schooling needs before buying. Add fish gradually over weeks, not all at once — each addition increases the bioload and gives bacteria time to catch up.',
        bodyHe: 'הכלל הישן "אינץ\' דג אחד לכל גלון" מיושן ומסוכן. קו מנחה טוב יותר: 1 ס"מ אורך דג בוגר לכל 4 ליטר מים, תוך התחשבות בגודל הדג הבוגר, לא בגודל שאתם קונים. חקרו את גודל הבוגר, המזג וצרכי הלהקה של כל מין לפני קנייה. הוסיפו דגים בהדרגה לאורך שבועות, לא הכל בבת אחת — כל הוספה מגבירה את העומס הביולוגי ונותנת לחיידקים זמן להדביק.',
      },
      {
        heading: 'Maintenance: The Weekly Ritual',
        headingHe: 'תחזוקה: הטקס השבועי',
        body: 'A healthy tank needs 25-30% water changes weekly, not monthly. Use a gravel vacuum to remove waste trapped in the substrate. Always dechlorinate new water (tap water contains chlorine that kills beneficial bacteria). Test water parameters weekly for the first three months, then monthly. Clean the filter in tank water, never tap water — the chlorine kills the bacteria you spent weeks cultivating.',
        bodyHe: 'מכל בריא דורש חילופי מים של 25-30% שבועי, לא חודשי. השתמשו בשואב חצץ להסרת פסולת הכלואה בתשתית. תמיד טהרו מים חדשים מכלור (מי ברז מכילים כלור שהורג חיידקים מועילים). בדקו פרמטרים שבועי בשלושת החודשים הראשונים, ואז חודשי. נקו את המסנן במי המכל, לעולם לא במי ברז — הכלור הורג את החיידקים שטיפחתם במשך שבועות.',
      },
    ],
  },
  ...dogArticles,
];

export function getArticleById(id: string): Article | undefined {
  return articles.find((a) => a.id === id);
}

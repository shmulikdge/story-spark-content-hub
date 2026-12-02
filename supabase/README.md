# הפעלה: קטלוג מוצרים ו-AliExpress

## 1. מסד הנתונים (פעם אחת, לפי הסדר)
1. `migrations/20261201120000_products_catalog.sql` – יוצר את הטבלה החדשה `products` עם RLS (קריאה לכולם, כתיבה למנהל בלבד). הטבלה הישנה לא נמחקת אלא עוברת לשם `products_legacy`.
2. `seed/products_seed.sql` – 159 המוצרים אחרי ניקוי כפילויות. בטוח להרצה חוזרת.

## 2. הפונקציה `fetch-aliexpress-product`
```
supabase secrets set ALIEXPRESS_APP_KEY=... ALIEXPRESS_APP_SECRET=... ALIEXPRESS_TRACKING_ID=...
supabase functions deploy fetch-aliexpress-product
```
אופציונלי: `ALLOWED_ORIGINS=https://הדומיין-שלכם` להגבלת CORS.
עד שהמפתחות מוגדרים, הייבוא מחזיר הודעה מתאימה וההוספה הידנית ממשיכה לעבוד.

## 3. מנהל
המשתמש חייב להיות בטבלת `user_roles` עם התפקיד `admin`. כתיבה ל-`products` ולפונקציה פתוחה רק לו.

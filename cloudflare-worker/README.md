# ViewEstate Analytics — הוראות התקנה

## 1. יצירת KV Namespace
ב-Cloudflare Dashboard: Workers & Pages → KV → Create namespace בשם `VE_KV`.

## 2. יצירת ה-Worker
- Workers & Pages → Create → Create Worker
- מחק את הקוד הקיים והדבק את `worker.js`
- Settings → Variables → Add binding:
  - Type: KV Namespace
  - Variable name: `VE_KV`
  - KV namespace: בחר את זה שיצרת

## 3. פרסום
Deploy. תקבל כתובת בסגנון:
https://viewestate-analytics.<account>.workers.dev

## 4. חיבור לאתר
ב-property.html (ובכל דף נכס) הוסף לפני tracking.js:
<script>window.VE_ANALYTICS_ENDPOINT="https://YOUR-WORKER-URL/collect";</script>
<script src="tracking.js"></script>

## 5. קריאת נתונים
- מהדפדפן: פתח https://YOUR-WORKER-URL/stats
- מגרוק: פשוט תגיד "תן לי את הסטטיסטיקות" ואני אמשוך את ה-JSON.

## הערות
- האירועים נשמרים 90 יום
- ה-KV בחינם עד 100,000 קריאות ליום — מספיק להתחלה
- אם רוצים גיבוי נוסף, אפשר להוסיף Webhook לאירוע lead בלבד

# ViewEstate — מעקב אנליטיקס פשוט (Google Analytics 4)

## למה זה פשוט
אין שרת, אין KV, אין קוד backend. גוגל עושה הכל בחינם.

## התקנה (5 דקות)

### 1. צור חשבון GA4
- היכנס ל-https://analytics.google.com
- צור Property חדש (חינם), בחר "Web"
- תן כתובת אתר, קבל מזהה מדידה: G-XXXXXXXX

### 2. הוסף ל-property.html — שתי שורות ב-head
```html
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXXX'');
</script>
<script src="tracking.js"></script>
```

### 3. סמן את השלט עם פרמטר QR
הכתובת על השלט:
https://your-site.com/property.html?id=NOVE-GAN&qr=1

### 4. קרא נתונים
ב-GA4: Reports → Engagement → Events
- page_view = כניסות
- qr_scan = סריקות QR
- video_play = השמעות וידאו
- form_open = הגיעו לטופס
- lead = השאירו פרטים (חם)

המרה: lead חלקי page_view.
ליד חם: lead חלקי form_open.

### 5. לשאול אותי
פשוט תגיד: "כמה נכנסו היום?" — ואני אדריך אותך איפה לראות את המספר.

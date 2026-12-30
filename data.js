/* ============================================================
   ViewEstate — מקור הנתונים המרכזי של האתר
   ------------------------------------------------------------
   זהו הקובץ היחיד שצריך לערוך כדי לעדכן נכסים ופרטי קשר.
   ניתן לערוך אותו ידנית, או דרך דף הניהול admin.html
   (שמייצא קובץ data.js מעודכן להורדה).

   טוען דרך <script src="data.js"> כך שהוא עובד גם מקומית
   (file://) וגם באתר חי — בלי צורך בשרת.
   ============================================================ */

window.VIEWESTATE_DATA = {

  /* ---- פרטי המתווך / המותג ---- */
  agent: {
    name:     "דורון",
    name_en:  "Doron",
    role:     "מתווך נכסים מוסמך",
    role_en:  "Licensed Real-Estate Agent",
    phone:    "0502448682",          // לתצוגה ולחיוג
    whatsapp: "972502448682",        // פורמט בינלאומי ל-wa.me
    email:    "",                    // אופציונלי
    photo:    "doron.jpg",
    site:     "viewestate.co.il",
    brand:    "ViewEstate"
  },

  /* ---- סטטיסטיקות (דף הבית) ---- */
  stats: [
    { num: "4K",   label: "סרטון ותמונות ברמה קולנועית" },
    { num: "QR",   label: "שלט במרפסת שסורקים מהרחוב" },
    { num: "VIP",  label: "דף נכס יוקרתי לדירה שלך" },
    { num: "100%", label: "ליווי אישי עד המכירה" }
  ],

  /* ---- המלצות לקוחות (דף הבית) ---- */
  testimonials: [
    {
      stars: 5,
      text:  "הסרטון שדורון הכין לדירה שלנו גרם לה להיראות כמו פנטהאוז. קיבלנו 4 הצעות רציניות תוך שבועיים.",
      name:  "מיכל ואורי כ.",
      role:  "מוכרים, תל אביב"
    },
    {
      stars: 5,
      text:  "הגעתי לדירה אחרי שסרקתי את ה-QR מהשלט במרפסת. הוידאו מכר לי אותה עוד לפני שנכנסתי.",
      name:  "גיל ט.",
      role:  "קונה, הרצליה"
    },
    {
      stars: 5,
      text:  "הייתי סקפטי אם הוידאו שווה את ההשקעה. הנכס נמכר ב-200,000 ₪ יותר ממה שציפיתי. מדבר בעד עצמו.",
      name:  "יוסי א.",
      role:  "מוכר, ירושלים"
    }
  ],

  /* ============================================================
     נכסים
     ------------------------------------------------------------
     כל נכס:
       id          — מזהה ייחודי באנגלית (משמש ב-URL: property.html?id=...)
       featured    — true = כרטיס גדול בראש הרשת בדף הבית
       saleStatus  — סטטוס מכירה: "sale" (למכירה) / "negotiation" (במשא ומתן) / "sold" (נמכר)
       status      — טקסט תווית ישן (לא בשימוש לתצוגה — saleStatus מחליף אותו)
       type        — סוג הנכס (פנטהאוז / וילה / דירת גן ...)
       name        — שם הנכס לתצוגה
       city, neighborhood
       price       — מספר (₪), יוצג עם פסיקים אוטומטית
       rooms, area, floor, floorsTotal, balcony, parking, year
       elevator, storage, condition  — טקסט חופשי לטבלת המפרט
       video       — קישור לסרטון mp4 (אפשר להשאיר ריק לשימוש בתמונה בלבד)
       poster      — תמונת רקע לסרטון / כרטיס
       gallery     — מערך קישורי תמונות (הראשונה = ראשית)
       description — תיאור הנכס
     ============================================================ */
  properties: [
    {
      id:           "herzliya-gold",          /* id kept so existing links / QR codes keep working */
      featured:     false,
      saleStatus:   "sale",
      status:       "נכס זמין למכירה",
      type:         "דירה",
      name:         "דירת 4 חדרים, ניסים אלוני 4",
      name_en:         "4-Room Apartment, 4 Nissim Aloni St.",
      type_en:         "Apartment",
      city:         "ראש העין",
      city_en:         "Rosh HaAyin",
      neighborhood: "פסגות אפק",
      neighborhood_en: "Psagot Afek",
      condition_en:    "",
      areaInfo:
        "ראש העין היא מהערים המבוקשות במרכז — שכונות חדשות ומטופחות, פארקים ושטחים ירוקים, מוסדות חינוך ומרכזי מסחר, וגישה נוחה לכביש 6, לכביש 5 ולגוש דן.",
      areaInfo_en:
        "Rosh HaAyin is one of the most sought-after cities in central Israel — new, well-kept neighborhoods, parks and green spaces, schools and shopping centers, with easy access to Highways 6 and 5 and the Tel Aviv metro area.",
      description_en:
        "A bright 4-room apartment on Nissim Aloni St. in Rosh HaAyin. 120 sqm with a 12 sqm balcony and 2 parking spaces. Open, light-filled living spaces and a modern kitchen. Right below the building is Shapir Center, a large shopping center with a supermarket.",
      price:        2500000,
      rooms:        4,
      area:         120,
      floor:        4,
      floorsTotal:  17,
      balcony:      12,
      parking:      2,
      year:         "",
      elevator:     "כן",
      storage:      "לא",
      condition:    "",
      video:        "videos/sample-tour9.mp4",
      poster:       "videos/sample-tour9-poster.jpg",
      gallery: [
        "images/sample-1.webp",
        "images/sample-2.webp",
        "images/sample-3.webp",
        "images/sample-4.webp",
        "images/sample-5.webp"
      ],
      description:
        "דירת 4 חדרים מוארת ברחוב ניסים אלוני 4, ראש העין. 120 מ\"ר, מרפסת של 12 מ\"ר ו-2 חניות. " +
        "חללים פתוחים ומוצפי אור ומטבח מודרני. מתחת לבניין נמצא שפיר סנטר, מרכז קניות גדול הכולל סופר."
    }
  ]
};

/* ============================================================
   ViewEstate Chat Agent — המוח
   ------------------------------------------------------------
   אייג'נט יחיד שיושב על כל דפי הנכס.
   קורא את window.VIEWESTATE_DATA (data.js) בזמן אמת.
   עונה על שאלות נפוצות, ממיין פניות, ואוסף לידים.
   ============================================================ */

(function () {
  'use strict';

  var CFG = {
    brand: 'ViewEstate',                // שם המותג בתשובות
    maxContextLen: 12000,               // אורך הקשר מקסימלי שנשלח למודל
    // להפעלת מודל שפה אמיתי: הדבק מפתח OpenAI/Anthropic כאן
    // בלי מפתח — עובד על לוגיקת מילות מפתח (חינם, מהיר, עובד offline)
    llm: {
      enabled: false,
      provider: 'openai',               // 'openai' | 'anthropic'
      apiKey: '',
      model: 'gpt-4o-mini'
    }
  };

  function data() {
    return (window.VIEWESTATE_DATA && window.VIEWESTATE_DATA.properties) || [];
  }
  function agent() {
    return (window.VIEWESTATE_DATA && window.VIEWESTATE_DATA.agent) || {};
  }

  function getPropertyById(id) {
    var list = data();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function currentProperty() {
    var params = new URLSearchParams(window.location.search);
    var id = params.get('id') || '';
    return getPropertyById(id) || data()[0] || null;
  }

  function fmtPrice(n) {
    if (n == null || n === '') return '';
    return Number(n).toLocaleString('he-IL') + ' ₪';
  }

  function statusLabel(p) {
    if (!p) return '';
    if (p.saleStatus === 'sale') return 'זמין למכירה';
    if (p.saleStatus === 'negotiation') return 'במשא ומתן';
    if (p.saleStatus === 'sold') return 'נמכר';
    return p.status || '';
  }

  /* ---------- זיהוי שאלות ---------- */
  var RULES = [
    {
      keys: ['מחיר', 'כמה עולה', 'עולה', 'תקציב', 'price'],
      answer: function (p) { return 'המחיר של ' + p.name + ' הוא ' + fmtPrice(p.price) + '.'; }
    },
    {
      keys: ['חדרים', 'חדר', 'rooms'],
      answer: function (p) { return p.name + ' כולל ' + p.rooms + ' חדרים.'; }
    },
    {
      keys: ['מ"ר', 'מטר', 'שטח', 'גודל', 'area'],
      answer: function (p) { return 'השטח הוא ' + p.area + ' מ"ר.'; }
    },
    {
      keys: ['קומה', 'floor'],
      answer: function (p) {
        if (!p.floor && !p.floorsTotal) return 'אין מידע על הקומה.';
        if (p.floor === 0) return 'זו דירת קרקע.';
        return 'הנכס בקומה ' + p.floor + ' מתוך ' + p.floorsTotal + '.';
      }
    },
    {
      keys: ['מרפסת', 'טרקלין חיצוני', 'balcony'],
      answer: function (p) {
        return p.balcony ? 'יש מרפסת של ' + p.balcony + ' מ"ר.' : 'אין מרפסת רשומה בנכס.';
      }
    },
    {
      keys: ['חניה', 'חניות', 'parking'],
      answer: function (p) { return 'יש ' + (p.parking || 0) + ' חניות.'; }
    },
    {
      keys: ['מעלית', 'elevator'],
      answer: function (p) { return p.elevator ? 'מעלית: ' + p.elevator + '.' : 'אין מידע על מעלית.'; }
    },
    {
      keys: ['מחסן', 'storage'],
      answer: function (p) { return p.storage ? 'מחסן: ' + p.storage + '.' : 'אין מידע על מחסן.'; }
    },
    {
      keys: ['מצב', 'שיפוץ', 'condition', 'renew'],
      answer: function (p) { return p.condition ? 'מצב הנכס: ' + p.condition + '.' : 'אין מידע על מצב הנכס.'; }
    },
    {
      keys: ['שנה', 'נבנה', 'year'],
      answer: function (p) { return p.year ? 'שנת בנייה: ' + p.year + '.' : 'אין מידע על שנת הבנייה.'; }
    },
    {
      keys: ['מיקום', 'איפה', 'כתובת', 'שכונה', 'עיר', 'location', 'where'],
      answer: function (p) {
        return p.name + ' נמצא ב' + p.neighborhood + ', ' + p.city + '.';
      }
    },
    {
      keys: ['פנוי', 'זמין', 'available', 'סטטוס', 'status'],
      answer: function (p) { return 'סטטוס: ' + statusLabel(p) + '.'; }
    },
    {
      keys: ['וידאו', 'סיור', 'video', 'tour'],
      answer: function (p) {
        return p.video ? 'יש סרטון סיור מצולם לנכס — אפשר לצפות בו בעמוד.' : 'אין סרטון לנכס זה, אבל יש גלריית תמונות.';
      }
    },
    {
      keys: ['אזור', 'סביבה', 'סביבת', 'אזור מגורים', 'area info'],
      answer: function (p) { return p.areaInfo || 'אין מידע מפורט על האזור.'; }
    },
    {
      keys: ['תיאור', 'ספר', 'מידע', 'על הנכס', 'description'],
      answer: function (p) { return p.description || ''; }
    }
  ];

  function matchRule(text) {
    var t = text.toLowerCase();
    for (var i = 0; i < RULES.length; i++) {
      var keys = RULES[i].keys;
      for (var j = 0; j < keys.length; j++) {
        if (t.indexOf(keys[j].toLowerCase()) !== -1) return RULES[i];
      }
    }
    return null;
  }

  /* ---------- לידים ---------- */
  var LEADS_KEY = 'viewestate_leads';

  function saveLead(lead) {
    var leads = [];
    try { leads = JSON.parse(localStorage.getItem(LEADS_KEY) || '[]'); } catch (e) { leads = []; }
    leads.push(lead);
    try { localStorage.setItem(LEADS_KEY, JSON.stringify(leads)); } catch (e) { /* ignore */ }
    return leads;
  }

  function buildWhatsAppLink(text) {
    var a = agent();
    var phone = a.whatsapp || '';
    if (!phone) return '';
    return 'https://wa.me/' + phone + '?text=' + encodeURIComponent(text);
  }

  /* ---------- תשובה ראשית ---------- */
  function reply(userText, prop) {
    var p = prop || currentProperty();
    if (!p) {
      return { text: 'לא הצלחתי לזהות את הנכס. נסה לפתוח את דף הנכס ישירות.', lead: false };
    }

    var rule = matchRule(userText);
    if (rule) {
      return { text: rule.answer(p), lead: false, property: p };
    }

    // ברכות / פתיחה
    var greet = /שלום|היי|בוקר טוב|ערב טוב|hello|hi/i.test(userText);
    if (greet) {
      return {
        text: 'שלום! אני העוזר הדיגיטלי של ' + CFG.brand + '. אני כאן בשביל ' + p.name + ' — ' + statusLabel(p) + '. ' +
              'אפשר לשאול אותי על מחיר, חדרים, שטח, מיקום, מפרט ועוד. רוצה שאסכם לך את הנכס?',
        lead: false, property: p
      };
    }

    // ברירת מחדל — הפניה לדורון
    var fallback = 'אין לי תשובה מדויקת על זה, אבל דורון יוכל לעזור לך אישית. ' +
                   'אפשר להשאיר פרטים ואחבר אותך אליו בוואטסאפ, או שתשאלי שאלה אחרת על הנכס.';
    return { text: fallback, lead: true, property: p };
  }

  /* ---------- ממשק ציבורי ---------- */
  window.ViewEstateAgent = {
    version: '1.0.0',
    config: CFG,
    currentProperty: currentProperty,
    getPropertyById: getPropertyById,
    allProperties: function () { return data(); },
    reply: reply,
    saveLead: saveLead,
    buildWhatsAppLink: buildWhatsAppLink,
    statusLabel: statusLabel,
    fmtPrice: fmtPrice
  };
})();
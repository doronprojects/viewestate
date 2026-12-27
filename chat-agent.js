/* ============================================================
   ViewEstate Chat Agent
   One central agent shared by every property page.
   Reads window.VIEWESTATE_DATA from data.js and answers only
   from the fields stored there.
   ============================================================ */

(function () {
  'use strict';

  function store() {
    return window.VIEWESTATE_DATA || window.PROPERTIES || {};
  }

  function list() {
    var data = store();
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.properties)) return data.properties;
    if (Array.isArray(window.PROPERTIES)) return window.PROPERTIES;
    return [];
  }

  function agentInfo() {
    var data = store();
    return (data && data.agent) || {};
  }

  function getPropertyById(id) {
    if (!id) return null;
    var props = list();
    for (var i = 0; i < props.length; i++) {
      if (props[i] && props[i].id === id) return props[i];
    }
    return null;
  }

  function getCurrentProperty() {
    var id = '';
    try {
      id = new URLSearchParams(window.location.search).get('id') || '';
    } catch (e) {
      id = '';
    }
    return getPropertyById(id);
  }

  function pageLang() {
    var lang = (document.documentElement && document.documentElement.lang) || '';
    if (lang.toLowerCase().indexOf('en') === 0) return 'en';
    try {
      if (localStorage.getItem('ve_lang') === 'en') return 'en';
    } catch (e) {}
    return 'he';
  }

  function isEnglishMessage(text) {
    if (pageLang() === 'en') return true;
    var latin = (text.match(/[A-Za-z]/g) || []).length;
    var hebrew = (text.match(/[\u0590-\u05FF]/g) || []).length;
    return latin >= 3 && latin > hebrew;
  }

  function pick(p, base, en) {
    if (!p) return '';
    if (en && p[base + '_en'] != null && String(p[base + '_en']).trim() !== '') return p[base + '_en'];
    return p[base] == null ? '' : p[base];
  }

  function hasValue(v) {
    return v != null && String(v).trim() !== '';
  }

  function fmtPrice(n, en) {
    if (!hasValue(n)) return '';
    var num = Number(n);
    if (isNaN(num)) return String(n);
    return num.toLocaleString(en ? 'en-US' : 'he-IL') + ' ₪';
  }

  function statusLabel(p, en) {
    if (!p) return '';
    if (p.saleStatus === 'sale') return en ? 'available for sale' : 'למכירה';
    if (p.saleStatus === 'negotiation') return en ? 'in negotiation' : 'במשא ומתן';
    if (p.saleStatus === 'sold') return en ? 'sold' : 'נמכר';
    return p.status || '';
  }

  function missing(en, topicHe, topicEn) {
    if (en) {
      return 'That detail (' + topicEn + ') is not listed for this property. I can connect you with Doron if you would like to confirm it.';
    }
    return 'הפרט הזה (' + topicHe + ') לא מופיע בנתוני הנכס. אם תרצו, אפשר לחבר אתכם לדורון כדי לוודא.';
  }

  function yesNo(v, en) {
    var s = String(v).trim();
    if (s === 'כן') return en ? 'yes' : 'כן';
    if (s === 'לא') return en ? 'no' : 'לא';
    return s;
  }

  function getGreeting(prop) {
    var p = prop === undefined ? getCurrentProperty() : prop;
    var en = pageLang() === 'en';
    var agentName = en ? (agentInfo().name_en || 'Doron') : (agentInfo().name || 'דורון');
    if (!p) {
      return en
        ? 'Hello, I am the ViewEstate assistant. Open a property page and I can answer from that listing\'s details.'
        : 'שלום, אני העוזר של ViewEstate. פתחו דף נכס ואוכל לענות לפי הפרטים של אותו נכס.';
    }
    var name = pick(p, 'name', en);
    if (en) {
      return 'Hello, I am the ViewEstate assistant for ' + name + '. Ask me about the price, size and rooms, location, or features. If you want to arrange a viewing, I can connect you with ' + agentName + '.';
    }
    return 'שלום, אני העוזר של ViewEstate עבור ' + name + '. אפשר לשאול על המחיר, השטח והחדרים, המיקום או המפרט. אם תרצו לתאם ביקור, אשמח לחבר אתכם ל' + agentName + '.';
  }

  function getQuickPrompts(prop) {
    var en = pageLang() === 'en';
    if (en) {
      return [
        { label: 'Price', message: 'What is the price?' },
        { label: 'Size and rooms', message: 'What is the size and how many rooms?' },
        { label: 'Location', message: 'Where is the property located?' },
        { label: 'Schedule a visit', message: 'Can I schedule a viewing?' }
      ];
    }
    return [
      { label: 'מחיר', message: 'מה המחיר?' },
      { label: 'שטח וחדרים', message: 'מה השטח וכמה חדרים?' },
      { label: 'מיקום וסביבה', message: 'איפה הנכס ומה יש בסביבה?' },
      { label: 'תיאום ביקור', message: 'אפשר לתאם ביקור בדירה?' }
    ];
  }

  var INTENT = [
    'לתאם', 'תיאום', 'ביקור', 'לבקר', 'לראות את הדירה', 'לראות את הנכס',
    'הצעה', 'להציע', 'משא ומתן', 'משכנתא', 'מימון', 'לקנות', 'רכישה',
    'לשכור', 'שכירות', 'לדבר עם דורון', 'לדבר עם', 'זמינות', 'לסגור', 'סגירה',
    'מעוניין', 'מעוניינת', 'רוצה לקנות',
    'schedule', 'viewing', 'visit', 'tour the', 'make an offer', 'offer',
    'negotiat', 'mortgage', 'financ', 'buy', 'purchase', 'rent',
    'speak with', 'talk to', 'doron', 'availability', 'closing', 'close the deal'
  ];

  function detectBuyingIntent(text) {
    var t = String(text || '').toLowerCase();
    if (/סיור מצולם|סרטון|וידאו|video/.test(t) && !/ביקור|לתאם|viewing|visit|schedule/.test(t)) return false;
    for (var i = 0; i < INTENT.length; i++) {
      if (t.indexOf(INTENT[i]) !== -1) return true;
    }
    return false;
  }

  function includesAny(text, keys) {
    for (var i = 0; i < keys.length; i++) {
      if (text.indexOf(keys[i]) !== -1) return true;
    }
    return false;
  }

  function answerFacts(text, p, en) {
    var t = text.toLowerCase();
    var parts = [];
    var name = pick(p, 'name', en);

    if (includesAny(t, ['מחיר', 'כמה עולה', 'עולה', 'price', 'cost', 'how much'])) {
      if (hasValue(p.price)) {
        parts.push(en
          ? 'The price of ' + name + ' is ' + fmtPrice(p.price, true) + '.'
          : 'המחיר של ' + name + ' הוא ' + fmtPrice(p.price, false) + '.');
      } else {
        parts.push(missing(en, 'מחיר', 'price'));
      }
    }

    var asksSize = includesAny(t, ['שטח', 'גודל', 'מ"ר', 'מר ', 'מטר', 'sqm', 'square', 'size', 'area']);
    var asksRooms = includesAny(t, ['חדרים', 'חדר', 'rooms', 'room']);
    if (asksSize || asksRooms) {
      var bits = [];
      if (asksRooms) {
        if (hasValue(p.rooms)) bits.push(en ? p.rooms + ' rooms' : p.rooms + ' חדרים');
        else parts.push(missing(en, 'חדרים', 'rooms'));
      }
      if (asksSize) {
        if (hasValue(p.area)) bits.push(en ? p.area + ' sqm' : p.area + ' מ"ר');
        else parts.push(missing(en, 'שטח', 'size'));
      }
      if (bits.length) {
        parts.push(en ? name + ' has ' + bits.join(' and ') + '.' : name + ': ' + bits.join(', ') + '.');
      }
    }

    if (includesAny(t, ['קומה', 'floor'])) {
      if (!hasValue(p.floor) && p.floor !== 0) {
        parts.push(missing(en, 'קומה', 'floor'));
      } else if (Number(p.floor) === 0 && hasValue(p.floorsTotal) && Number(p.floorsTotal) !== 0) {
        parts.push(en ? 'It is a ground-floor property, in a building of ' + p.floorsTotal + ' floors.' : 'זו קומת קרקע, בבניין של ' + p.floorsTotal + ' קומות.');
      } else if (Number(p.floor) === 0) {
        parts.push(en ? 'The listed floor is 0.' : 'הקומה הרשומה היא 0.');
      } else if (hasValue(p.floorsTotal) && Number(p.floorsTotal) !== 0) {
        parts.push(en ? 'The property is on floor ' + p.floor + ' of ' + p.floorsTotal + '.' : 'הנכס בקומה ' + p.floor + ' מתוך ' + p.floorsTotal + '.');
      } else {
        parts.push(en ? 'The property is on floor ' + p.floor + '.' : 'הנכס בקומה ' + p.floor + '.');
      }
    }

    if (includesAny(t, ['חניה', 'חניות', 'parking'])) {
      if (hasValue(p.parking) || p.parking === 0) {
        parts.push(en ? 'Parking spaces listed: ' + p.parking + '.' : 'חניות רשומות: ' + p.parking + '.');
      } else {
        parts.push(missing(en, 'חניה', 'parking'));
      }
    }

    if (includesAny(t, ['מרפסת', 'balcony', 'terrace', 'טרסה', 'טראסה'])) {
      if (hasValue(p.balcony) && Number(p.balcony) > 0) {
        parts.push(en ? 'There is a balcony of ' + p.balcony + ' sqm.' : 'יש מרפסת של ' + p.balcony + ' מ"ר.');
      } else if (p.balcony === 0 || p.balcony === '0') {
        parts.push(en ? 'The listing records a balcony size of 0 sqm.' : 'בנתוני הנכס גודל המרפסת הרשום הוא 0 מ"ר.');
      } else {
        parts.push(missing(en, 'מרפסת', 'balcony'));
      }
    }

    if (includesAny(t, ['מעלית', 'elevator'])) {
      parts.push(hasValue(p.elevator) ? (en ? 'Elevator: ' + yesNo(p.elevator, true) + '.' : 'מעלית: ' + p.elevator + '.') : missing(en, 'מעלית', 'elevator'));
    }
    if (includesAny(t, ['מחסן', 'storage'])) {
      parts.push(hasValue(p.storage) ? (en ? 'Storage: ' + yesNo(p.storage, true) + '.' : 'מחסן: ' + p.storage + '.') : missing(en, 'מחסן', 'storage'));
    }
    if (includesAny(t, ['מצב', 'שיפוץ', 'condition'])) {
      var cond = pick(p, 'condition', en);
      parts.push(hasValue(cond) ? (en ? 'Condition: ' + cond + '.' : 'מצב הנכס: ' + cond + '.') : missing(en, 'מצב הנכס', 'condition'));
    }
    if (includesAny(t, ['שנת', 'נבנה', 'year', 'built'])) {
      parts.push(hasValue(p.year) ? (en ? 'Year built: ' + p.year + '.' : 'שנת בנייה: ' + p.year + '.') : missing(en, 'שנת בנייה', 'year built'));
    }

    if (includesAny(t, ['מיקום', 'איפה', 'כתובת', 'שכונה', 'עיר', 'סביבה', 'אזור', 'location', 'where', 'neighborhood', 'neighbourhood'])) {
      var city = pick(p, 'city', en);
      var hood = pick(p, 'neighborhood', en);
      var place = [hood, city].filter(hasValue).join(en ? ', ' : ', ');
      if (place) {
        parts.push(en ? name + ' is in ' + place + '.' : name + ' נמצא ב' + place + '.');
      } else {
        parts.push(missing(en, 'מיקום', 'location'));
      }
      var areaInfo = pick(p, 'areaInfo', en);
      if (includesAny(t, ['סביבה', 'אזור', 'neighborhood', 'area']) && hasValue(areaInfo)) {
        parts.push(String(areaInfo));
      }
    }

    if (includesAny(t, ['תיאור', 'ספר לי', 'על הנכס', 'description', 'tell me about'])) {
      var desc = pick(p, 'description', en);
      parts.push(hasValue(desc) ? String(desc) : missing(en, 'תיאור', 'description'));
    }

    if (includesAny(t, ['מפרט', 'מאפיין', 'יתרון', 'features', 'feature', 'highlights', 'specs'])) {
      var feats = [];
      if (hasValue(p.rooms)) feats.push(en ? p.rooms + ' rooms' : p.rooms + ' חדרים');
      if (hasValue(p.area)) feats.push(en ? p.area + ' sqm' : p.area + ' מ"ר');
      if (hasValue(p.balcony) && Number(p.balcony) > 0) feats.push(en ? 'balcony ' + p.balcony + ' sqm' : 'מרפסת ' + p.balcony + ' מ"ר');
      if (hasValue(p.parking)) feats.push(en ? p.parking + ' parking' : p.parking + ' חניות');
      if (hasValue(p.elevator)) feats.push(en ? 'elevator: ' + yesNo(p.elevator, true) : 'מעלית: ' + p.elevator);
      if (hasValue(p.storage)) feats.push(en ? 'storage: ' + yesNo(p.storage, true) : 'מחסן: ' + p.storage);
      var condition = pick(p, 'condition', en);
      if (hasValue(condition)) feats.push(en ? 'condition: ' + condition : 'מצב: ' + condition);
      if (hasValue(p.year)) feats.push(en ? 'built ' + p.year : 'שנת בנייה ' + p.year);
      var description = pick(p, 'description', en);
      if (feats.length) parts.push((en ? 'Listed details: ' : 'פרטים רשומים: ') + feats.join(en ? '; ' : '; ') + '.');
      if (hasValue(description)) parts.push(String(description));
      if (!feats.length && !hasValue(description)) parts.push(missing(en, 'מפרט', 'features'));
    }

    if (includesAny(t, ['סטטוס', 'נמכר', 'status', 'sold']) && !detectBuyingIntent(text)) {
      var st = statusLabel(p, en);
      parts.push(st ? (en ? 'Status: ' + st + '.' : 'סטטוס: ' + st + '.') : missing(en, 'סטטוס', 'status'));
    }

    if (includesAny(t, ['וידאו', 'סרטון', 'video'])) {
      if (hasValue(p.video)) parts.push(en ? 'This property has a video tour on the page.' : 'לנכס הזה יש סרטון סיור בעמוד.');
      else parts.push(en ? 'No video is listed for this property. The page has a photo gallery.' : 'לא רשום סרטון לנכס הזה. בעמוד יש גלריית תמונות.');
    }

    return parts;
  }

  function reply(message, prop) {
    var p = prop === undefined ? getCurrentProperty() : prop;
    var text = String(message || '').trim();
    var en = isEnglishMessage(text);
    var intent = detectBuyingIntent(text);

    if (!p) {
      return {
        text: en
          ? 'I could not identify this property from the page address, so I will not guess its details. You can open a property page, or I can connect you with Doron.'
          : 'לא הצלחתי לזהות את הנכס מכתובת הדף, ולכן לא אנחש את הפרטים שלו. אפשר לפתוח דף נכס, או שאוכל לחבר אתכם לדורון.',
        buyingIntent: intent,
        handoff: intent ? 'whatsapp' : null,
        lead: intent,
        property: null
      };
    }

    if (intent) {
      var facts = answerFacts(text, p, en);
      var offer = en
        ? 'I can connect you with Doron through the WhatsApp button already on this page.'
        : 'אפשר לחבר אתכם לדורון דרך כפתור הוואטסאפ שכבר נמצא בעמוד.';
      return {
        text: (facts.length ? facts.join(' ') + ' ' : '') + offer,
        buyingIntent: true,
        handoff: 'whatsapp',
        lead: true,
        property: p
      };
    }

    var greet = /שלום|היי|בוקר טוב|ערב טוב|hello|\bhi\b/i.test(text);
    if (greet && !answerFacts(text, p, en).length) {
      return { text: getGreeting(p), buyingIntent: false, handoff: null, lead: false, property: p };
    }

    var answers = answerFacts(text, p, en);
    if (answers.length) {
      return { text: answers.join(' '), buyingIntent: false, handoff: null, lead: false, property: p };
    }

    return {
      text: en
        ? 'I do not have that detail in this property\'s data, so I will not guess. You can ask about the price, size, rooms, location, or listed features, or I can connect you with Doron.'
        : 'אין לי את הפרט הזה בנתוני הנכס, ולכן לא אנחש. אפשר לשאול על מחיר, שטח, חדרים, מיקום או מפרט רשום, או שאוכל לחבר אתכם לדורון.',
      buyingIntent: false,
      handoff: null,
      lead: false,
      property: p,
      unknown: true
    };
  }

  window.ViewEstateAgent = {
    version: '2.0.0',
    getCurrentProperty: getCurrentProperty,
    currentProperty: getCurrentProperty,
    getPropertyById: getPropertyById,
    allProperties: list,
    getGreeting: getGreeting,
    getQuickPrompts: getQuickPrompts,
    reply: reply,
    detectBuyingIntent: detectBuyingIntent,
    statusLabel: statusLabel,
    fmtPrice: fmtPrice
  };
})();

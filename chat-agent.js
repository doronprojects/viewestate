/* ============================================================
   ViewEstate Chat Agent
   One central coordinator agent shared by every property page.
   Reads window.VIEWESTATE_DATA from data.js, answers only from
   the fields stored there (current property and the catalog),
   and runs a structured Hebrew lead-triage conversation that
   saves its state and events locally.
   ============================================================ */

/* כתובת ה-Apps Script שמקבלת לידים וסריקות (מסתיימת ב-/exec) */
window.VE_LEADS_ENDPOINT = window.VE_LEADS_ENDPOINT || 'PASTE_APPS_SCRIPT_URL';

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
      return 'I have no information about the ' + topicEn + '. Leave your details and Doron will get back to you with an answer.';
    }
    return 'אין לי מידע על ' + topicHe + '. אפשר להשאיר פרטים, ודורון יחזור אליכם עם תשובה.';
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
    return en ? 'Hello, I am your agent.\nHow can I help?' : 'שלום, אני הסוכן שלכם.\nאיך אפשר לעזור?';
  }

  function getQuickPrompts(prop) {
    var en = pageLang() === 'en';
    if (en) {
      return [
        { label: 'Price', message: 'What is the price?' },
        { label: 'About the home', message: 'What is the size, how many rooms and which floor?' },
        { label: 'The area', message: 'Where is the property and what is in the area?' },
        { label: 'Book a visit', message: 'Can I schedule a viewing?' }
      ];
    }
    return [
      { label: 'מחיר', message: 'מה המחיר?' },
      { label: 'פרטי הדירה', message: 'מה השטח, כמה חדרים ואיזו קומה?' },
      { label: 'מה יש בסביבה', message: 'איפה הנכס ומה יש בסביבה?' },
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

    if (includesAny(t, ['קניות', 'סופר', 'חנויות', 'מרכז מסחרי', 'סביבה', 'shopping', 'supermarket', 'shops', 'in the area']) && /שפיר סנטר/.test(p.description || '')) {
      parts.push(en ? 'Right below the building is Shapir Center, a large shopping center with a supermarket.' : 'מתחת לבניין נמצא שפיר סנטר, מרכז קניות גדול הכולל סופר.');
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

  /* ───────────── Lead triage (single coordinator state) ───────────── */
  var LEAD_STATE_KEY = 've_lead_triage';
  var LEADS_KEY = 've_leads';
  var LEAD_EVENTS_KEY = 've_lead_events';

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  function leadKey(p) {
    return (p && p.id) || 'unknown';
  }

  function freshLead(p) {
    return {
      property_id: leadKey(p),
      property_name: p ? (p.name || '') : '',
      stage: 'interest',
      interest: '',
      budget: '',
      financing: '',
      timeline: '',
      viewing: '',
      name: '',
      phone: '',
      status: 'in_progress',
      started: new Date().toISOString(),
      updated: new Date().toISOString()
    };
  }

  function getLeadState(p) {
    var all = readJson(LEAD_STATE_KEY, {});
    var st = all && all[leadKey(p)];
    return st && typeof st === 'object' ? st : null;
  }

  function saveLeadState(p, st) {
    var all = readJson(LEAD_STATE_KEY, {});
    if (!all || typeof all !== 'object' || Array.isArray(all)) all = {};
    st.updated = new Date().toISOString();
    all[leadKey(p)] = st;
    writeJson(LEAD_STATE_KEY, all);
  }

  function logLeadEvent(name, p, st, extra) {
    var ev = {
      event: name,
      property_id: leadKey(p),
      stage: st ? st.stage : '',
      timestamp: new Date().toISOString(),
      channel: 'chat'
    };
    if (extra) {
      for (var k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k)) ev[k] = extra[k];
      }
    }
    var arr = readJson(LEAD_EVENTS_KEY, []);
    if (!Array.isArray(arr)) arr = [];
    arr.push(ev);
    if (arr.length > 300) arr = arr.slice(arr.length - 300);
    writeJson(LEAD_EVENTS_KEY, arr);
    if (typeof window.veTrack === 'function') {
      try { window.veTrack(name, { property_id: leadKey(p), channel: 'chat', stage: ev.stage }); } catch (e) {}
    }
  }

  function saveCompletedLead(st) {
    var arr = readJson(LEADS_KEY, []);
    if (!Array.isArray(arr)) arr = [];
    arr.push({
      property_id: st.property_id,
      property_name: st.property_name,
      interest: st.interest,
      budget: st.budget,
      financing: st.financing,
      timeline: st.timeline,
      viewing: st.viewing,
      name: st.name,
      phone: st.phone,
      status: st.status,
      source: 'chat',
      timestamp: new Date().toISOString()
    });
    if (arr.length > 200) arr = arr.slice(arr.length - 200);
    writeJson(LEADS_KEY, arr);
  }

  /* Sends the lead to Doron. Resolves true only when the server confirmed it was saved. */
  function sendLead(st) {
    var url = String(window.VE_LEADS_ENDPOINT || '');
    if (url.indexOf('https://') !== 0) return Promise.resolve(false);
    var qr = false;
    try { qr = !!new URLSearchParams(window.location.search).get('qr'); } catch (e) {}
    return fetch(url, {
      method: 'POST',
      body: JSON.stringify({
        type: 'lead', property_id: st.property_id, property_name: st.property_name,
        name: st.name, phone: st.phone, interest: st.interest, budget: st.budget,
        timeline: st.timeline, viewing: st.viewing, source: qr ? 'qr' : 'site'
      })
    }).then(function (r) { return r.json(); })
      .then(function (r) { return !!(r && r.ok); })
      .catch(function () { return false; });
  }

  function getLeads() {
    var arr = readJson(LEADS_KEY, []);
    return Array.isArray(arr) ? arr : [];
  }

  function extractPhone(text) {
    var m = String(text || '').match(/(?:\+?972|0)[\d\s\-]{7,13}\d/);
    if (!m) return '';
    var digits = m[0].replace(/[^\d+]/g, '');
    var plain = digits.replace(/\D/g, '');
    if (plain.length < 9 || plain.length > 12) return '';
    return digits;
  }

  function extractName(text, phone) {
    var t = String(text || '');
    if (phone) t = t.replace(phone, ' ');
    t = t.replace(/(?:\+?972|0)[\d\s\-]{7,13}\d/g, ' ');
    var m = t.match(/(?:קוראים לי|שמי|השם שלי|אני|my name is|i am|i'm)\s+([^,،.\d]+)/i);
    if (m) t = m[1];
    t = t.replace(/[,،.:;!?\-–|/]+/g, ' ').replace(/\s+/g, ' ').trim();
    t = t.replace(/^(?:ו|and)\s+/i, '').trim();
    if (!t || t.length > 40) return '';
    if (/\d/.test(t)) return '';
    return t;
  }

  function wantsToStop(text) {
    return /לא תודה|לא מעוניין|לא מעוניינת|לא עכשיו|בטל|עצור|no thanks|not interested|stop|cancel/i.test(text);
  }

  function stageQuestion(stage, p, en) {
    var name = p ? pick(p, 'name', en) : '';
    if (en) {
      if (stage === 'interest') return 'Gladly. A few short questions and Doron will get back to you.\nAre you looking to buy, or just want more details?';
      if (stage === 'budget') return 'What is your rough budget? Will you need a mortgage?';
      if (stage === 'timeline') return 'When would you like to move forward?';
      if (stage === 'viewing') return 'Would you like to see the home? Tell me which day and time suit you.';
      if (stage === 'contact') return 'Last one: your name and phone number?\nThey are used only to handle your inquiry, under the privacy policy.';
      return '';
    }
    if (stage === 'interest') return 'בשמחה. כמה שאלות קצרות, ודורון יחזור אליכם.\nאתם מחפשים לקנות, או רק רוצים עוד פרטים?';
    if (stage === 'budget') return 'מה התקציב בערך? תצטרכו משכנתא?';
    if (stage === 'timeline') return 'מתי תרצו להתקדם?';
    if (stage === 'viewing') return 'רוצים לראות את הדירה? כתבו איזה יום ושעה נוחים לכם.';
    if (stage === 'contact') return 'ולסיום, מה השם ומספר הטלפון?\nהפרטים ישמשו לטיפול בפנייה בלבד, לפי מדיניות הפרטיות.';
    return '';
  }

  function stageChips(stage, en) {
    if (en) {
      if (stage === 'interest') return [{ label: 'Interested in buying', message: 'I am interested in buying' }, { label: 'Just details', message: 'I mainly want more details' }];
      if (stage === 'budget') return [{ label: 'With a mortgage', message: 'The purchase depends on a mortgage' }, { label: 'No mortgage', message: 'No mortgage needed' }];
      if (stage === 'timeline') return [{ label: 'Soon', message: 'Soon' }, { label: 'Coming months', message: 'In the coming months' }, { label: 'Later', message: 'Later' }];
      if (stage === 'viewing') return [{ label: 'Yes, schedule', message: 'Yes, I would like to schedule a viewing' }, { label: 'Not now', message: 'No viewing for now' }];
      return [];
    }
    if (stage === 'interest') return [{ label: 'מעוניין/ת לרכוש', message: 'אני מעוניין/ת לרכוש' }, { label: 'רק פרטים', message: 'אני רוצה בעיקר פרטים נוספים' }];
    if (stage === 'budget') return [{ label: 'עם משכנתא', message: 'הרכישה תלויה במשכנתא' }, { label: 'ללא משכנתא', message: 'ללא צורך במשכנתא' }];
    if (stage === 'timeline') return [{ label: 'בהקדם', message: 'בהקדם' }, { label: 'בחודשים הקרובים', message: 'בחודשים הקרובים' }, { label: 'בהמשך', message: 'בהמשך' }];
    if (stage === 'viewing') return [{ label: 'כן, לתאם ביקור', message: 'כן, אשמח לתאם ביקור' }, { label: 'לא כרגע', message: 'לא כרגע, בלי ביקור' }];
    return [];
  }

  function classifyFinancing(text, en) {
    var t = text.toLowerCase();
    if (/ללא משכנתא|בלי משכנתא|אין צורך במשכנתא|ללא צורך במשכנתא|הון עצמי|מזומן|no mortgage|cash/.test(t)) return en ? 'no mortgage' : 'ללא משכנתא';
    if (/משכנתא|מימון|mortgage|financ/.test(t)) return en ? 'mortgage / financing' : 'משכנתא / מימון';
    return '';
  }

  function startTriage(p, en, prefix) {
    var st = getLeadState(p);
    if (!st || st.status === 'completed' || st.status === 'declined') {
      st = freshLead(p);
      saveLeadState(p, st);
      logLeadEvent('lead_triage_start', p, st);
    }
    var q = stageQuestion(st.stage, p, en);
    return {
      text: (prefix ? prefix + ' ' : '') + q,
      buyingIntent: true,
      handoff: null,
      lead: true,
      triage: true,
      stage: st.stage,
      chips: stageChips(st.stage, en),
      property: p
    };
  }

  function continueTriage(text, p, en) {
    var st = getLeadState(p);
    if (!st) return null;

    if (wantsToStop(text)) {
      st.status = 'declined';
      saveLeadState(p, st);
      logLeadEvent('lead_triage_declined', p, st);
      return {
        text: en
          ? 'No problem. I am here if you want to ask anything else about the home.'
          : 'אין בעיה. אני כאן אם תרצו לשאול עוד משהו על הדירה.',
        buyingIntent: false, handoff: null, lead: false, triage: false, stage: st.stage, property: p
      };
    }

    /* A factual question in the middle of triage is answered, then the current question is repeated. */
    var facts = answerFacts(text, p, en);
    var looksLikeQuestion = /\?|מה |כמה|איפה|האם יש|what|how much|where/i.test(text);
    if (facts.length && looksLikeQuestion && st.stage !== 'contact') {
      return {
        text: facts.join(' ') + ' ' + stageQuestion(st.stage, p, en),
        buyingIntent: true, handoff: null, lead: true, triage: true, stage: st.stage,
        chips: stageChips(st.stage, en), property: p
      };
    }

    var stage = st.stage;
    if (stage === 'interest') {
      st.interest = text;
      st.stage = 'budget';
    } else if (stage === 'budget') {
      st.budget = text;
      st.financing = classifyFinancing(text, false);
      st.stage = 'timeline';
    } else if (stage === 'timeline') {
      st.timeline = text;
      st.stage = 'viewing';
    } else if (stage === 'viewing') {
      st.viewing = text;
      st.stage = 'contact';
    } else if (stage === 'contact') {
      var phone = extractPhone(text);
      var nm = extractName(text, phone);
      if (phone) st.phone = phone;
      if (nm) st.name = nm;
      if (!st.phone) {
        saveLeadState(p, st);
        return {
          text: en
            ? 'I did not catch a phone number. Please send a phone number' + (st.name ? '' : ' and your full name') + ' so Doron can get back to you.'
            : 'לא זיהיתי מספר טלפון. אפשר לכתוב אותו שוב' + (st.name ? '' : ', יחד עם השם') + '?',
          buyingIntent: true, handoff: null, lead: true, triage: true, stage: 'contact', property: p
        };
      }
      st.stage = 'done';
      st.status = 'completed';
      saveLeadState(p, st);
      saveCompletedLead(st);
      var sending = sendLead(st);
      logLeadEvent('lead', p, st, { lead_status: 'completed' });
      logLeadEvent('lead_triage_complete', p, st);
      var row = function (k, v) { return v ? k + ': ' + v + '\n' : ''; };
      var facts = en
        ? row('Interest', st.interest) + row('Budget', st.budget) + row('When', st.timeline) + row('Visit', st.viewing) + row('Phone', st.phone)
        : row('עניין', st.interest) + row('תקציב', st.budget) + row('מתי', st.timeline) + row('ביקור', st.viewing) + row('טלפון', st.phone);
      var summary = (en ? 'Thank you' + (st.name ? ', ' + st.name : '') + '. This is what I noted:\n' : 'תודה' + (st.name ? ', ' + st.name : '') + '. זה מה שרשמתי:\n') + facts.trim();
      var note = (en ? 'Hello Doron, please get back to me about ' + pick(p, 'name', true) + '.\n' + row('Name', st.name) : 'שלום דורון, אשמח שתחזור אליי לגבי ' + pick(p, 'name', false) + '.\n' + row('שם', st.name)) + facts.trim();
      return {
        text: summary, buyingIntent: true, handoff: null, lead: true, triage: false,
        stage: 'done', leadCompleted: true, sending: sending, leadSummary: note, property: p
      };
    } else {
      return null;
    }

    saveLeadState(p, st);
    logLeadEvent('lead_triage_step', p, st, { answered: stage });
    return {
      text: stageQuestion(st.stage, p, en),
      buyingIntent: true, handoff: null, lead: true, triage: true, stage: st.stage,
      chips: stageChips(st.stage, en), property: p
    };
  }

  function triageActive(p) {
    var st = getLeadState(p);
    return !!(st && st.status === 'in_progress');
  }

  /* ───────────── Cross-property catalog from data.js ───────────── */
  function asksCatalog(text) {
    var t = text.toLowerCase();
    return /נכסים אחרים|נכס אחר|אילו נכסים|איזה נכסים|כל הנכסים|רשימת הנכסים|נכסים נוספים|עוד נכסים|other propert|other listing|all propert|which propert|list of propert|more propert/.test(t);
  }

  function catalogAnswer(p, en) {
    var props = list();
    if (!props.length) {
      return en ? 'The property catalog is not available right now.' : 'קטלוג הנכסים אינו זמין כרגע.';
    }
    var lines = props.map(function (x) {
      var bits = [pick(x, 'name', en)];
      var place = [pick(x, 'neighborhood', en), pick(x, 'city', en)].filter(hasValue).join(', ');
      if (place) bits.push(place);
      if (hasValue(x.price)) bits.push(fmtPrice(x.price, en));
      if (hasValue(x.rooms)) bits.push(en ? x.rooms + ' rooms' : x.rooms + ' חדרים');
      var st = statusLabel(x, en);
      if (st) bits.push(st);
      if (p && x.id === p.id) bits.push(en ? '(this page)' : '(העמוד הנוכחי)');
      return '• ' + bits.join(' — ');
    });
    return (en ? 'These are the properties listed in ViewEstate:' : 'אלה הנכסים הרשומים ב-ViewEstate:') + '\n' + lines.join('\n');
  }

  function reply(message, prop) {
    var p = prop === undefined ? getCurrentProperty() : prop;
    var text = String(message || '').trim();
    var en = isEnglishMessage(text);
    var intent = detectBuyingIntent(text) || /להשאיר פרטים|השארת פרטים|פרטים שלי|חזרו אלי|תחזרו אלי|leave my details|leave details|call me back|contact me/i.test(text);

    if (!p) {
      if (asksCatalog(text)) {
        return { text: catalogAnswer(null, en), buyingIntent: false, handoff: null, lead: false, property: null };
      }
      return {
        text: en
          ? 'I could not identify this property from the page address, so I will not guess its details. You can open a property page, or ask which properties are listed.'
          : 'לא הצלחתי לזהות את הנכס מכתובת הדף, ולכן לא אנחש את הפרטים שלו. אפשר לפתוח דף נכס, או לשאול אילו נכסים רשומים.',
        buyingIntent: intent,
        handoff: null,
        lead: intent,
        property: null
      };
    }

    if (asksCatalog(text)) {
      return { text: catalogAnswer(p, en), buyingIntent: false, handoff: null, lead: false, property: p };
    }

    if (triageActive(p)) {
      var step = continueTriage(text, p, en);
      if (step) return step;
    }

    if (intent) {
      var facts = answerFacts(text, p, en);
      return startTriage(p, en, facts.length ? facts.join(' ') : '');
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
        ? 'I do not have an exact answer to that. Ask me about the price, size, rooms or area, or write "leave my details" and Doron will get back to you.'
        : 'על זה אין לי תשובה מדויקת. אפשר לשאול אותי על מחיר, שטח, חדרים וסביבה, או לכתוב "להשאיר פרטים" ודורון יחזור אליכם.',
      buyingIntent: false,
      handoff: null,
      lead: false,
      property: p,
      unknown: true
    };
  }

  window.ViewEstateAgent = {
    version: '3.0.0',
    getCurrentProperty: getCurrentProperty,
    currentProperty: getCurrentProperty,
    getPropertyById: getPropertyById,
    allProperties: list,
    getGreeting: getGreeting,
    getQuickPrompts: getQuickPrompts,
    reply: reply,
    detectBuyingIntent: detectBuyingIntent,
    statusLabel: statusLabel,
    fmtPrice: fmtPrice,
    getLeadState: getLeadState,
    getLeads: getLeads,
    triageActive: triageActive
  };
})();

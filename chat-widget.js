/* ============================================================
   ViewEstate Chat Widget — הממשק
   ------------------------------------------------------------
   כפתור צף + חלון צ'אט. עובד בכל דף נכס.
   תלוי ב-chat-agent.js (המוח) ו-data.js (הנתונים).
   ============================================================ */

(function () {
  'use strict';

  var ROOT_ID = 've-chat-root';
  if (document.getElementById(ROOT_ID)) return; // כבר קיים

  var agent = window.ViewEstateAgent;
  if (!agent) {
    console.warn('[ViewEstate] chat-agent.js לא נטען');
    return;
  }

  var prop = agent.currentProperty();
  var A = (window.VIEWESTATE_DATA && window.VIEWESTATE_DATA.agent) || {};

  /* ---------- CSS ---------- */
  var css = '
    #' + ROOT_ID + ' { all: initial; font-family: inherit; }
    #' + ROOT_ID + ' * { box-sizing: border-box; margin: 0; padding: 0; }
    #' + ROOT_ID + ' .ve-btn {
      position: fixed; bottom: 88px; right: 18px; z-index: 9999;
      width: 58px; height: 58px; border-radius: 50%;
      background: #1C1008; color: #E8D5A8;
      border: 2px solid #9A7230;
      display: flex; align-items: center; justify-content: center;
      cursor: pointer; box-shadow: 0 8px 24px rgba(28,16,8,0.35);
      transition: transform .25s, background .25s;
    }
    #' + ROOT_ID + ' .ve-btn:hover { transform: scale(1.06); background: #9A7230; color: #fff; }
    #' + ROOT_ID + ' .ve-btn svg { width: 26px; height: 26px; stroke: currentColor; fill: none; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    #' + ROOT_ID + ' .ve-panel {
      position: fixed; bottom: 160px; right: 18px; z-index: 9999;
      width: min(380px, calc(100vw - 32px)); height: min(560px, calc(100vh - 200px));
      background: #F8F4EE; border-radius: 14px;
      box-shadow: 0 16px 48px rgba(28,16,8,0.28);
      display: none; flex-direction: column; overflow: hidden;
      border: 1px solid rgba(154,114,48,0.25);
    }
    #' + ROOT_ID + ' .ve-panel.open { display: flex; }
    #' + ROOT_ID + ' .ve-head {
      background: #1C1008; color: #FAF6F0; padding: 14px 16px;
      display: flex; align-items: center; justify-content: space-between;
    }
    #' + ROOT_ID + ' .ve-head h3 { font-size: 15px; font-weight: 700; letter-spacing: .5px; }
    #' + ROOT_ID + ' .ve-head span { font-size: 11px; color: rgba(248,244,238,0.65); }
    #' + ROOT_ID + ' .ve-close {
      background: none; border: none; color: rgba(248,244,238,0.7);
      font-size: 20px; cursor: pointer; padding: 4px 8px;
    }
    #' + ROOT_ID + ' .ve-msgs {
      flex: 1; overflow-y: auto; padding: 14px 12px;
      display: flex; flex-direction: column; gap: 10px;
      scrollbar-width: thin;
    }
    #' + ROOT_ID + ' .ve-msg { max-width: 85%; padding: 10px 13px; border-radius: 12px; font-size: 14px; line-height: 1.6; }
    #' + ROOT_ID + ' .ve-msg.bot { background: #E5DFCE; color: #1C1008; align-self: flex-start; border-bottom-right-radius: 3px; }
    #' + ROOT_ID + ' .ve-msg.user { background: #9A7230; color: #fff; align-self: flex-end; border-bottom-left-radius: 3px; }
    #' + ROOT_ID + ' .ve-lead {
      background: #1C1008; color: #FAF6F0; padding: 12px;
      border-radius: 10px; align-self: stretch;
    }
    #' + ROOT_ID + ' .ve-lead p { font-size: 12.5px; color: rgba(248,244,238,0.8); margin-bottom: 8px; }
    #' + ROOT_ID + ' .ve-lead input {
      width: 100%; background: rgba(248,244,238,0.08); border: 1px solid rgba(248,244,238,0.2);
      color: #FAF6F0; padding: 9px 11px; border-radius: 6px; font-size: 13.5px; margin-bottom: 7px;
    }
    #' + ROOT_ID + ' .ve-lead input::placeholder { color: rgba(248,244,238,0.35); }
    #' + ROOT_ID + ' .ve-lead button {
      width: 100%; background: #25D366; color: #fff; border: none;
      padding: 10px; border-radius: 6px; font-size: 13.5px; font-weight: 700; cursor: pointer;
    }
    #' + ROOT_ID + ' .ve-lead button:hover { background: #1ebe5d; }
    #' + ROOT_ID + ' .ve-input {
      display: flex; gap: 8px; padding: 10px 12px;
      background: #EDE8DF; border-top: 1px solid rgba(154,114,48,0.18);
    }
    #' + ROOT_ID + ' .ve-input input {
      flex: 1; background: #F8F4EE; border: 1px solid rgba(154,114,48,0.25);
      padding: 10px 12px; border-radius: 8px; font-size: 14px; color: #1C1008;
    }
    #' + ROOT_ID + ' .ve-input input:focus { outline: none; border-color: #9A7230; }
    #' + ROOT_ID + ' .ve-input button {
      background: #9A7230; color: #fff; border: none; border-radius: 8px;
      padding: 0 16px; font-size: 16px; cursor: pointer;
    }
    #' + ROOT_ID + ' .ve-input button:hover { background: #7a5a24; }
    @media (max-width: 480px) {
      #' + ROOT_ID + ' .ve-panel { bottom: 0; right: 0; left: 0; width: 100%; height: 70vh; border-radius: 14px 14px 0 0; }
      #' + ROOT_ID + ' .ve-btn { bottom: 78px; }
    }
  ';

  var style = document.createElement('style);
  style.textContent = css;
  document.head.appendChild(style);

  /* ---------- DOM ---------- */
  var root = document.createElement('div);
  root.id = ROOT_ID;

  root.innerHTML = '
    <button class="ve-btn" title="שוחח עם העוזר הדיגיטלי" aria-label="צ'אט">
      <svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
    </button>
    <div class="ve-panel">
      <div class="ve-head">
        <div><h3>עוזר ' + (A.brand || 'ViewEstate') + '</h3><span>' + (prop ? prop.name : 'נדל"ן') + '</span></div>
        <button class="ve-close" title="סגור">×</button>
      </div>
      <div class="ve-msgs"></div>
      <div class="ve-input">
        <input type="text" placeholder="שאלה על הנכס..." autocomplete="off">
        <button title="שלח">➤</button>
      </div>
    </div>
  ';
  document.body.appendChild(root);

  var btn = root.querySelector('.ve-btn);
  var panel = root.querySelector('.ve-panel);
  var closeBtn = root.querySelector('.ve-close);
  var msgs = root.querySelector('.ve-msgs);
  var input = root.querySelector('.ve-input input);
  var sendBtn = root.querySelector('.ve-input button);

  function toggle(open) {
    panel.classList.toggle('open', open !== undefined ? open : !panel.classList.contains('open'));
    if (panel.classList.contains('open')) input.focus();
  }
  btn.addEventListener('click', function () { toggle(); });
  closeBtn.addEventListener('click', function () { toggle(false); });

  function addMsg(text, who) {
    var d = document.createElement('div);
    d.className = 've-msg ' + who;
    d.textContent = text;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }

  function addLeadForm() {
    var d = document.createElement('div);
    d.className = 've-msg ve-lead';
    d.innerHTML = '<p>השאר פרטים ודורון יחזור אליך בוואטסאפ:</p>' +
      '<input type="text" placeholder="שם" class="ve-lead-name">' +
      '<input type="tel" placeholder="טלפון" class="ve-lead-phone">' +
      '<button>שלח לדורון</button>';
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    var nameIn = d.querySelector('.ve-lead-name);
    var phoneIn = d.querySelector('.ve-lead-phone);
    var b = d.querySelector('button);
    b.addEventListener('click', function () {
      var name = (nameIn.value || '').trim();
      var phone = (phoneIn.value || '').trim();
      if (!name || !phone) { nameIn.focus(); return; }
      var lead = {
        name: name, phone: phone,
        property: prop ? prop.id : '',
        propertyName: prop ? prop.name : '',
        ts: new Date().toISOString(),
        page: window.location.href
      };
      agent.saveLead(lead);
      var wa = agent.buildWhatsAppLink('היי דורון, קיבלתי פנייה מהאתר על ' + (prop ? prop.name : 'נכס') + '. שמי ' + name + ', טלפון: ' + phone);
      d.innerHTML = '<p style="color:#A8E6A1">נשמר! פותח וואטסאפ לדורון...</p>';
      setTimeout(function () { if (wa) window.open(wa, '_blank'); }, 600);
    });
  }

  function handleSend() {
    var text = (input.value || '').trim();
    if (!text) return;
    input.value = '';
    addMsg(text, 'user);
    var res = agent.reply(text, prop);
    addMsg(res.text, 'bot);
    if (res.lead) addLeadForm();
  }

  sendBtn.addEventListener('click', handleSend);
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') handleSend();
  });

  // פתיחה ראשונה עם ברכה
  setTimeout(function () {
    var res = agent.reply('שלום', prop);
    addMsg(res.text, 'bot);
  }, 800);
})();
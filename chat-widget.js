/* ============================================================
   ViewEstate Chat Widget
   AI chat bubble and panel only. It does not create a WhatsApp
   button. Buying-intent handoff uses the existing page link.
   ============================================================ */

(function () {
  'use strict';

  var ROOT_ID = 've-chat-root';
  if (document.getElementById(ROOT_ID)) return;

  var agent = window.ViewEstateAgent;
  if (!agent) {
    console.warn('[ViewEstate] chat-agent.js did not load');
    return;
  }

  function isEn() {
    var lang = (document.documentElement && document.documentElement.lang) || '';
    return lang.toLowerCase().indexOf('en') === 0;
  }

  function track(name, extra) {
    if (typeof window.veTrack !== 'function') return;
    try { window.veTrack(name, extra || {}); } catch (e) {}
  }

  var css = [
    '#' + ROOT_ID + ' { all: initial; }',
    '#' + ROOT_ID + ' * { box-sizing: border-box; }',
    '#' + ROOT_ID + ' .ve-btn {',
    '  position: fixed; bottom: 92px; right: 16px; z-index: 9998;',
    '  width: 56px; height: 56px; border-radius: 50%;',
    '  background: #1a1814; color: #E8D5A8;',
    '  border: 1.5px solid #C9A35A;',
    '  display: flex; align-items: center; justify-content: center;',
    '  cursor: pointer;',
    '  box-shadow: 0 10px 28px rgba(0,0,0,0.38);',
    '  transition: box-shadow .3s, border-color .3s, transform .3s;',
    '}',
    '#' + ROOT_ID + ' .ve-btn:hover, #' + ROOT_ID + ' .ve-btn:focus-visible {',
    '  border-color: #E8D5A8; box-shadow: 0 0 18px rgba(201,163,90,0.55); transform: translateY(-1px);',
    '}',
    '#' + ROOT_ID + ' .ve-btn svg { width: 24px; height: 24px; stroke: currentColor; fill: none; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }',
    '#' + ROOT_ID + ' .ve-panel {',
    '  position: fixed; bottom: 160px; right: 16px; z-index: 9999;',
    '  width: min(380px, calc(100vw - 28px));',
    '  height: min(540px, calc(100vh - 190px));',
    '  background: #1a1814; color: rgba(248,244,238,0.95);',
    '  border: 1.5px solid #C9A35A; border-radius: 16px;',
    '  box-shadow: 0 22px 60px rgba(0,0,0,0.5);',
    '  display: none; flex-direction: column; overflow: hidden;',
    '  font-family: Heebo, "Noto Serif Hebrew", serif;',
    '  direction: rtl;',
    '}',
    '#' + ROOT_ID + ' .ve-panel.open { display: flex; }',
    '#' + ROOT_ID + ' .ve-panel.ltr { direction: ltr; }',
    '#' + ROOT_ID + ' .ve-head {',
    '  background: #221f1a; color: rgba(248,244,238,0.95);',
    '  padding: 14px 16px; display: flex; align-items: center; justify-content: space-between; gap: 12px;',
    '  border-bottom: 1px solid rgba(201,163,90,0.35);',
    '}',
    '#' + ROOT_ID + ' .ve-head h3 {',
    '  margin: 0; font-family: "Noto Serif Hebrew", "Playfair Display", serif;',
    '  font-size: 18px; font-weight: 700; color: #E8D5A8;',
    '}',
    '#' + ROOT_ID + ' .ve-head span { display: block; margin-top: 2px; font-size: 12px; color: rgba(248,244,238,0.72); }',
    '#' + ROOT_ID + ' .ve-close {',
    '  background: none; border: 1px solid rgba(201,163,90,0.45); color: #E8D5A8;',
    '  width: 32px; height: 32px; border-radius: 50%; font-size: 18px; cursor: pointer;',
    '}',
    '#' + ROOT_ID + ' .ve-msgs {',
    '  flex: 1; overflow-y: auto; padding: 14px 12px;',
    '  display: flex; flex-direction: column; gap: 10px; background: #1a1814;',
    '}',
    '#' + ROOT_ID + ' .ve-msg { max-width: 88%; padding: 10px 13px; border-radius: 12px; font-size: 14px; line-height: 1.65; }',
    '#' + ROOT_ID + ' .ve-msg.bot { background: #26221c; color: rgba(248,244,238,0.95); align-self: flex-start; border: 1px solid rgba(201,163,90,0.22); }',
    '#' + ROOT_ID + ' .ve-msg.user { background: #C9A35A; color: #1a1814; align-self: flex-end; }',
    '#' + ROOT_ID + ' .ve-chips { display: flex; flex-wrap: wrap; gap: 8px; }',
    '#' + ROOT_ID + ' .ve-chip, #' + ROOT_ID + ' .ve-handoff {',
    '  border: 1px solid #C9A35A; background: #221f1a; color: #E8D5A8;',
    '  border-radius: 999px; padding: 8px 12px; font-size: 13px; cursor: pointer;',
    '}',
    '#' + ROOT_ID + ' .ve-chip:hover, #' + ROOT_ID + ' .ve-handoff:hover { box-shadow: 0 0 14px rgba(201,163,90,0.4); border-color: #E8D5A8; }',
    '#' + ROOT_ID + ' .ve-input {',
    '  display: flex; gap: 8px; padding: 10px 12px;',
    '  background: #221f1a; border-top: 1px solid rgba(201,163,90,0.28);',
    '}',
    '#' + ROOT_ID + ' .ve-input input {',
    '  flex: 1; min-width: 0; background: #26221c; border: 1px solid rgba(201,163,90,0.35);',
    '  color: rgba(248,244,238,0.95); padding: 10px 12px; border-radius: 10px; font-size: 14px;',
    '}',
    '#' + ROOT_ID + ' .ve-input input:focus { outline: none; border-color: #C9A35A; box-shadow: 0 0 0 2px rgba(201,163,90,0.2); }',
    '#' + ROOT_ID + ' .ve-input button {',
    '  background: #C9A35A; color: #1a1814; border: none; border-radius: 10px;',
    '  padding: 0 14px; font-size: 15px; font-weight: 700; cursor: pointer;',
    '}',
    '.ve-wa-highlight { outline: 3px solid #C9A35A !important; outline-offset: 3px; box-shadow: 0 0 22px rgba(201,163,90,0.75) !important; }',
    '@media (max-width: 480px) {',
    '  #' + ROOT_ID + ' .ve-panel { bottom: 84px; right: 8px; left: 8px; width: auto; height: min(68vh, calc(100vh - 170px)); border-radius: 16px; }',
    '  #' + ROOT_ID + ' .ve-btn { bottom: 88px; right: 14px; }',
    '}'
  ].join('\n');

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var root = document.createElement('div');
  root.id = ROOT_ID;
  function doronCta() {
    return document.querySelector('a.cta-wa') || document.querySelector('a[href*="wa.me"]');
  }
  var useDoronCta = !!doronCta();

  root.innerHTML =
    (useDoronCta ? '' :
    '<button class="ve-btn" type="button" aria-label="צ\'אט">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>' +
    '</button>') +
    '<div class="ve-panel" role="dialog" aria-label="ViewEstate chat">' +
      '<div class="ve-head">' +
        '<div><h3></h3><span></span></div>' +
        '<button class="ve-close" type="button" aria-label="סגור">×</button>' +
      '</div>' +
      '<div class="ve-msgs"></div>' +
      '<div class="ve-input">' +
        '<input type="text" autocomplete="off">' +
        '<button type="button" aria-label="שלח">➤</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(root);

  var btn = root.querySelector('.ve-btn');
  var panel = root.querySelector('.ve-panel');
  var closeBtn = root.querySelector('.ve-close');
  var msgs = root.querySelector('.ve-msgs');
  var input = root.querySelector('.ve-input input');
  var sendBtn = root.querySelector('.ve-input button');
  var title = root.querySelector('.ve-head h3');
  var subtitle = root.querySelector('.ve-head span');
  var greeted = false;

  function currentProp() {
    return agent.getCurrentProperty ? agent.getCurrentProperty() : agent.currentProperty();
  }

  function refreshChrome() {
    var p = currentProp();
    var en = isEn();
    panel.classList.toggle('ltr', en);
    title.textContent = en ? 'ViewEstate assistant' : 'העוזר של ViewEstate';
    subtitle.textContent = p ? (en && p.name_en ? p.name_en : p.name) : (en ? 'Property' : 'נכס');
    input.placeholder = en ? 'Ask about this property...' : 'שאלה על הנכס...';
    if (btn) btn.setAttribute('aria-label', en ? 'Chat' : 'צ\'אט');
  }

  function addMsg(text, who) {
    var d = document.createElement('div');
    d.className = 've-msg ' + who;
    d.textContent = text;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }

  function addChips() {
    var p = currentProp();
    var prompts = agent.getQuickPrompts ? agent.getQuickPrompts(p) : [];
    var wrap = document.createElement('div');
    wrap.className = 've-chips';
    prompts.forEach(function (item) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 've-chip';
      b.textContent = item.label;
      b.addEventListener('click', function () { ask(item.message); });
      wrap.appendChild(b);
    });
    msgs.appendChild(wrap);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function findExistingWhatsApp() {
    return document.querySelector('a.cta-wa[href*="wa.me"]') || document.querySelector('a[href*="wa.me"]');
  }

  function handoffToExistingWhatsApp() {
    var link = findExistingWhatsApp();
    if (link) {
      link.scrollIntoView({ behavior: 'smooth', block: 'center' });
      link.classList.add('ve-wa-highlight');
      setTimeout(function () { link.classList.remove('ve-wa-highlight'); }, 2400);
      bypassWaIntercept = true;
      var waUrl = link.href;
      var popup = null;
      try { popup = window.open(waUrl, '_blank', 'noopener'); } catch (err) { popup = null; }
      if (!popup) link.click();
      bypassWaIntercept = false;
      track('chat_whatsapp_handoff', { property_id: currentProp() && currentProp().id });
      return true;
    }
    var form = document.getElementById('leadForm');
    if (form) {
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var field = form.querySelector('input, textarea');
      if (field) field.focus();
    }
    return false;
  }

  function addHandoff() {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 've-handoff';
    b.textContent = isEn() ? 'Connect me with Doron' : 'העבר אותי לדורון בוואטסאפ';
    b.addEventListener('click', handoffToExistingWhatsApp);
    msgs.appendChild(b);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function ask(text) {
    text = String(text || '').trim();
    if (!text) return;
    addMsg(text, 'user');
    var res = agent.reply(text, currentProp());
    addMsg(res.text, 'bot');
    if (res.buyingIntent || res.handoff === 'whatsapp') addHandoff();
    track('chat_message', { property_id: currentProp() && currentProp().id, buyingIntent: !!res.buyingIntent });
  }

  function greetIfNeeded() {
    if (greeted) return;
    greeted = true;
    refreshChrome();
    var p = currentProp();
    addMsg(agent.getGreeting ? agent.getGreeting(p) : agent.reply('שלום', p).text, 'bot');
    addChips();
  }

  function toggle(open) {
    var next = open !== undefined ? open : !panel.classList.contains('open');
    panel.classList.toggle('open', next);
    if (next) {
      greetIfNeeded();
      refreshChrome();
      input.focus();
      track('chat_open', { property_id: currentProp() && currentProp().id });
    }
  }

  if (btn) btn.addEventListener('click', function () { toggle(); });

  var bypassWaIntercept = false;
  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a.cta-wa, a[href*="wa.me"]') : null;
    if (!link) return;
    if (bypassWaIntercept) return;
    e.preventDefault();
    e.stopPropagation();
    toggle(true);
  }, true);
  closeBtn.addEventListener('click', function () { toggle(false); });
  sendBtn.addEventListener('click', function () {
    var text = (input.value || '').trim();
    input.value = '';
    ask(text);
  });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var text = (input.value || '').trim();
      input.value = '';
      ask(text);
    }
  });

  refreshChrome();
})();

/* ============================================================
   ViewEstate — השארת הודעה לסוכן בדף הנכס
   ------------------------------------------------------------
   כפתור צף שפותח טופס קצר: שם, טלפון והודעה.
   כל עוד לא הוגדרה כתובת Apps Script, ההודעה נפתחת מוכנה
   בוואטסאפ של הסוכן. אחרי שמגדירים אותה, הפרטים נשמרים
   ישירות בגיליון, ובמקרה של תקלה מוצע וואטסאפ.
   ============================================================ */
/* כתובת ה-Apps Script שמקבלת לידים וסריקות (מסתיימת ב-/exec) */
window.VE_LEADS_ENDPOINT = window.VE_LEADS_ENDPOINT || 'PASTE_APPS_SCRIPT_URL';

(function () {
  'use strict';
  if (document.getElementById('ve-chat-root')) return;
  var D = window.VIEWESTATE_DATA || {}, A = D.agent || {}, q = {};
  try { new URLSearchParams(location.search).forEach(function (v, k) { q[k] = v; }); } catch (e) {}
  var P = (D.properties || []).filter(function (p) { return p.id === q.id; })[0] || null;
  var en = (document.documentElement.lang || '').toLowerCase().indexOf('en') === 0;
  var who = (en ? A.name_en : A.name) || 'דורון', prop = P ? (en && P.name_en ? P.name_en : P.name) : '';
  var T = en ? {
    btn: 'Leave a message', close: 'Close', h: 'Interested? Leave a message', sub: who + ' will get back to you', name: 'Name', phone: 'Phone', msg: 'Message (optional)', ph: 'When is a good time to visit?',
    send: 'Send', sendWa: 'Send on WhatsApp', wait: 'Sending…', bad: 'Please check the phone number', need: 'Please add your name',
    ok: 'Thank you. Your message was sent, and ' + who + ' will get back to you.', wa: 'The message is ready in WhatsApp. Tap send there and ' + who + ' will get it.', again: 'WhatsApp did not open? Tap here',
    fail: 'The message could not be sent. You can send it on WhatsApp:', note: 'Your details are used only to get back to you.', priv: 'Privacy policy', hello: 'Hello ' + who + ', I am interested in ', n: 'Name', p: 'Phone', m: 'Message'
  } : {
    btn: 'השאירו הודעה', close: 'סגירה', h: 'מתעניינים? השאירו הודעה', sub: who + ' יחזור אליכם', name: 'שם', phone: 'טלפון', msg: 'הודעה (לא חובה)', ph: 'למשל: מתי אפשר לבוא לראות?',
    send: 'שליחה', sendWa: 'שליחה בוואטסאפ', wait: 'שולח…', bad: 'כדאי לבדוק את מספר הטלפון', need: 'חסר שם',
    ok: 'תודה. ההודעה נשלחה, ו' + who + ' יחזור אליכם.', wa: 'ההודעה מוכנה בוואטסאפ. לחצו שם על שליחה, ו' + who + ' יקבל אותה.', again: 'הוואטסאפ לא נפתח? לחצו כאן',
    fail: 'ההודעה לא נשלחה. אפשר לשלוח אותה בוואטסאפ:', note: 'הפרטים ישמשו רק כדי לחזור אליכם.', priv: 'מדיניות פרטיות', hello: 'שלום ' + who + ', אני מתעניין/ת בנכס ', n: 'שם', p: 'טלפון', m: 'הודעה'
  };
  var live = String(window.VE_LEADS_ENDPOINT).indexOf('https://') === 0, F = '"Noto Serif Hebrew",Georgia,serif', R = '#ve-chat-root ';
  var css = [
    R + '*{box-sizing:border-box;margin:0;font-family:' + F + '}',
    R + '.ve-btn{position:fixed;z-index:9998;right:16px;bottom:calc(12px + env(safe-area-inset-bottom));height:54px;padding:0 24px;border-radius:27px;background:#C9A35A;color:#1a1814;border:0;font-size:17px;font-weight:700;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.5);transition:background .25s,box-shadow .25s}',
    /* פס אור עובר על הכפתור והילה נפתחת סביבו כל 5 שניות, עד שהמבקר פותח את הטופס */
    '@keyframes ve-glow{0%,62%{transform:scale(1);background-position:-30% 0;box-shadow:0 10px 30px rgba(0,0,0,.5),0 0 0 0 rgba(232,213,168,.75)}74%{transform:scale(1.06)}78%{box-shadow:0 10px 34px rgba(0,0,0,.5),0 0 0 7px rgba(232,213,168,.4)}90%{transform:scale(1);background-position:130% 0}94%,100%{transform:scale(1);background-position:130% 0;box-shadow:0 10px 30px rgba(0,0,0,.5),0 0 0 18px rgba(232,213,168,0)}}',
    '@media(prefers-reduced-motion:no-preference){' + R + '.ve-btn.glow{background:#C9A35A linear-gradient(105deg,rgba(255,248,228,0) 38%,rgba(255,248,228,.85) 50%,rgba(255,248,228,0) 62%) -30% 0/250% 100% no-repeat;animation:ve-glow 5s ease-in-out infinite}' + R + '.ve-btn.glow:hover,' + R + '.ve-btn.glow:focus-visible{animation-play-state:paused}}',
    R + '.ve-btn:hover{background:#E8D5A8;box-shadow:0 0 20px rgba(201,163,90,.5)}',
    R + '.ve-btn.is-open{visibility:hidden}',
    R + '.ve-panel{position:fixed;z-index:9999;right:16px;bottom:calc(12px + env(safe-area-inset-bottom));width:min(390px,calc(100vw - 32px));max-height:calc(100dvh - 32px);overflow:auto;padding:26px 24px 22px;border-radius:20px;background:#221f1a;color:#F8F4EE;border:1px solid rgba(201,163,90,.55);box-shadow:0 30px 80px rgba(0,0,0,.65);opacity:0;visibility:hidden;transform:translateY(16px);transition:opacity .28s,transform .28s,visibility 0s .28s}',
    R + '.ve-panel.open{opacity:1;visibility:visible;transform:none;transition:opacity .28s,transform .28s}',
    R + '.ve-x{position:absolute;top:14px;inset-inline-end:14px;width:44px;height:44px;border:0;background:none;color:#E8D5A8;font-size:28px;line-height:1;cursor:pointer}',
    R + 'h2{font-size:24px;line-height:1.25;font-weight:700;padding-inline-end:40px}',
    R + '.ve-sub{margin-top:6px;font-size:16px;line-height:1.5;color:rgba(248,244,238,.82)}',
    R + 'label{display:block;margin-top:16px;font-size:15px;color:rgba(248,244,238,.88)}',
    R + 'input,' + R + 'textarea{display:block;width:100%;margin-top:6px;padding:13px 15px;border-radius:12px;border:1px solid rgba(201,163,90,.4);background:#1a1814;color:#F8F4EE;font-size:17px;line-height:1.4;resize:none}',
    R + 'input::placeholder,' + R + 'textarea::placeholder{color:rgba(248,244,238,.5)}',
    R + '[aria-invalid=true]{border-color:#F0A392}',
    R + '.ve-err{min-height:22px;margin-top:8px;font-size:15px;color:#F5B5A7}',
    R + '.ve-send,' + R + '.ve-wa{display:flex;align-items:center;justify-content:center;width:100%;min-height:56px;margin-top:4px;border:0;border-radius:12px;background:#C9A35A;color:#1a1814;font-size:18px;font-weight:700;text-decoration:none;cursor:pointer;transition:background .25s}',
    R + '.ve-send:hover,' + R + '.ve-wa:hover{background:#E8D5A8}' + R + '.ve-send[disabled]{opacity:.6;cursor:default}',
    R + '.ve-note{margin-top:12px;font-size:13.5px;line-height:1.5;color:rgba(248,244,238,.72)}' + R + '.ve-note a{color:#E8D5A8}',
    R + '.ve-done{font-size:19px;line-height:1.6;padding:8px 0 18px}',
    R + ':focus-visible{outline:2px solid #E8D5A8;outline-offset:2px}',
    '@media(max-width:600px){' + R + '.ve-panel{bottom:calc(80px + env(safe-area-inset-bottom));max-height:calc(100dvh - 96px)}}',
    '@media(prefers-reduced-motion:reduce){' + R + '*{transition:none!important}}'
  ].join('');
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function el(tag, attrs, text) { var e = document.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
  var root = el('div', { id: 've-chat-root', dir: en ? 'ltr' : 'rtl' });
  var btn = el('button', { type: 'button', 'class': 've-btn glow', 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-controls': 've-msg-panel' }, T.btn);
  var panel = el('div', { 'class': 've-panel', id: 've-msg-panel', role: 'dialog', 'aria-labelledby': 've-msg-h' });
  var x = el('button', { type: 'button', 'class': 've-x', 'aria-label': T.close }, '×');
  var form = el('form', { novalidate: '' });
  function field(tag, id, label, attrs) { var l = el('label', { 'for': id }, label), i = el(tag, attrs); i.id = id; form.appendChild(l); form.appendChild(i); return i; }
  panel.appendChild(x); panel.appendChild(el('h2', { id: 've-msg-h' }, T.h)); panel.appendChild(el('p', { 'class': 've-sub' }, (prop ? prop + '. ' : '') + T.sub));
  var fN = field('input', 've-f-name', T.name, { type: 'text', autocomplete: 'name', maxlength: 60 });
  var fP = field('input', 've-f-phone', T.phone, { type: 'tel', autocomplete: 'tel', inputmode: 'tel', dir: 'ltr', maxlength: 20, style: 'text-align:' + (en ? 'left' : 'right') });
  var fM = field('textarea', 've-f-msg', T.msg, { rows: 2, maxlength: 280, placeholder: T.ph });
  var err = el('p', { 'class': 've-err', role: 'alert' }), send = el('button', { type: 'submit', 'class': 've-send' }, live ? T.send : T.sendWa), note = el('p', { 'class': 've-note' }, T.note + ' ');
  note.appendChild(el('a', { href: 'privacy.html' }, T.priv));
  form.appendChild(err); form.appendChild(send); form.appendChild(note); panel.appendChild(form);
  var done = el('div', { 'aria-live': 'polite' }); panel.appendChild(done);
  root.appendChild(btn); root.appendChild(panel); document.body.appendChild(root);

  function toggle(open) {
    panel.classList.toggle('open', open); btn.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', open);
    if (!open && panel.contains(document.activeElement)) btn.focus({ preventScroll: true });
  }
  btn.addEventListener('click', function () { btn.classList.remove('glow'); toggle(true); x.focus({ preventScroll: true }); });
  x.addEventListener('click', function () { toggle(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && panel.classList.contains('open')) toggle(false); });

  function waUrl() {
    var t = T.hello + (prop || 'ViewEstate') + '.\n' + T.n + ': ' + fN.value.trim() + '\n' + T.p + ': ' + fP.value.trim() + (fM.value.trim() ? '\n' + T.m + ': ' + fM.value.trim() : '');
    return 'https://wa.me/' + String(A.whatsapp || '972502448682').replace(/\D/g, '') + '?text=' + encodeURIComponent(t);
  }
  function finish(text, link) {
    form.hidden = true; form.style.display = 'none'; done.textContent = ''; done.appendChild(el('p', { 'class': 've-done' }, text));
    if (link) done.appendChild(el('a', { 'class': 've-wa', href: waUrl(), target: '_blank', rel: 'noopener' }, link));
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var noName = !fN.value.trim(), d = fP.value.replace(/\D/g, ''), badP = d.length < 9 || d.length > 13;
    fN.setAttribute('aria-invalid', noName); fP.setAttribute('aria-invalid', badP); err.textContent = noName ? T.need : badP ? T.bad : '';
    if (noName || badP) { (noName ? fN : fP).focus(); return; }
    if (!live) { window.open(waUrl(), '_blank', 'noopener'); finish(T.wa, T.again); return; }
    send.disabled = true; send.textContent = T.wait;
    fetch(window.VE_LEADS_ENDPOINT, { method: 'POST', body: JSON.stringify({ type: 'lead', property_id: P ? P.id : 'unknown', property_name: P ? P.name : '', name: fN.value.trim(), phone: fP.value.trim(), interest: fM.value.trim(), source: q.qr ? 'qr' : 'site' }) })
      .then(function (r) { return r.json(); }).then(function (r) { if (!r || !r.ok) throw 0; finish(T.ok); })
      .catch(function () { finish(T.fail, T.sendWa); });
  });
})();

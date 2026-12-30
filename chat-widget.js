/* Configurable WhatsApp number (international format, digits only). */
const WHATSAPP_PHONE = (typeof window !== 'undefined' && window.VE_WHATSAPP_PHONE) || '972502448682';

/* ============================================================
   ViewEstate Chat Widget
   The single floating chat launcher and its panel. It is always
   rendered, and it never creates a WhatsApp or contact button.
   Lead triage happens inside the panel via chat-agent.js.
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

  var EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

  var css = [
    '#' + ROOT_ID + ' { all: initial; }',
    '#' + ROOT_ID + ' * { box-sizing: border-box; }',

    /* ── Launcher ── */
    '#' + ROOT_ID + ' .ve-btn {',
    '  position: fixed; bottom: 16px; right: 18px; z-index: 9998;',
    '  width: 52px; height: 52px; border-radius: 50%; padding: 0; margin: 0;',
    '  background: radial-gradient(circle at 32% 26%, #2c2820 0%, #221f1a 46%, #1a1814 100%);',
    '  color: #E8D5A8;',
    '  border: 1.5px solid #C9A35A;',
    '  display: flex; align-items: center; justify-content: center;',
    '  cursor: pointer; -webkit-tap-highlight-color: transparent;',
    '  box-shadow: 0 12px 30px rgba(0,0,0,0.48), 0 2px 6px rgba(0,0,0,0.35), inset 0 1px 0 rgba(232,213,168,0.14);',
    '  transition: transform .35s ' + EASE + ', box-shadow .35s ' + EASE + ', border-color .35s ' + EASE + ', background .35s ' + EASE + ';',
    '}',
    '#' + ROOT_ID + ' .ve-btn::after {',
    '  content: ""; position: absolute; inset: -6px; border-radius: 50%;',
    '  border: 1px solid rgba(201,163,90,0.35); opacity: 0.9;',
    '  transition: opacity .35s ' + EASE + ', transform .35s ' + EASE + ';',
    '  pointer-events: none;',
    '}',
    '#' + ROOT_ID + ' .ve-btn:hover {',
    '  transform: translateY(-2px); border-color: #E8D5A8;',
    '  box-shadow: 0 16px 36px rgba(0,0,0,0.52), 0 0 22px rgba(201,163,90,0.5), inset 0 1px 0 rgba(232,213,168,0.2);',
    '}',
    '#' + ROOT_ID + ' .ve-btn:hover::after { opacity: 0; transform: scale(1.12); }',
    '#' + ROOT_ID + ' .ve-btn:focus-visible { outline: 2px solid #E8D5A8; outline-offset: 3px; }',
    '#' + ROOT_ID + ' .ve-btn:active { transform: translateY(0) scale(0.94); }',
    '#' + ROOT_ID + ' .ve-btn.is-open {',
    '  background: #C9A35A; color: #1a1814; border-color: #E8D5A8;',
    '  box-shadow: 0 12px 30px rgba(0,0,0,0.5), 0 0 18px rgba(201,163,90,0.35);',
    '}',
    '#' + ROOT_ID + ' .ve-btn.is-open::after { opacity: 0; }',
    '#' + ROOT_ID + ' .ve-ico {',
    '  position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;',
    '  transition: opacity .32s ' + EASE + ', transform .42s ' + EASE + ';',
    '}',
    '#' + ROOT_ID + ' .ve-ico svg { width: 25px; height: 25px; stroke: currentColor; fill: none; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }',
    '#' + ROOT_ID + ' .ve-ico-chat { opacity: 1; transform: rotate(0deg) scale(1); }',
    '#' + ROOT_ID + ' .ve-ico-close { opacity: 0; transform: rotate(-90deg) scale(0.6); }',
    '#' + ROOT_ID + ' .ve-btn.is-open .ve-ico-chat { opacity: 0; transform: rotate(90deg) scale(0.6); }',
    '#' + ROOT_ID + ' .ve-btn.is-open .ve-ico-close { opacity: 1; transform: rotate(0deg) scale(1); }',

    /* ── Panel ── */
    '#' + ROOT_ID + ' .ve-panel {',
    '  position: fixed; bottom: 76px; right: 18px; left: auto; z-index: 9999;',
    '  width: min(300px, calc(100vw - 36px));',
    '  height: min(312px, 39dvh);',
    '  max-height: 40dvh;',
    '  background: linear-gradient(180deg, rgba(34,31,26,0.96) 0%, rgba(26,24,20,0.97) 28%);',
    '  -webkit-backdrop-filter: blur(18px) saturate(1.1); backdrop-filter: blur(18px) saturate(1.1);',
    '  color: rgba(248,244,238,0.95);',
    '  border: 1px solid rgba(201,163,90,0.55); border-radius: 20px;',
    '  box-shadow: 0 30px 70px rgba(0,0,0,0.58), 0 8px 22px rgba(0,0,0,0.38), 0 0 0 1px rgba(201,163,90,0.08), inset 0 1px 0 rgba(232,213,168,0.08);',
    '  display: flex; flex-direction: column; overflow: hidden;',
    '  font-family: Heebo, "Noto Serif Hebrew", serif;',
    '  direction: rtl;',
    '  transform-origin: bottom right;',
    '  opacity: 0; visibility: hidden; pointer-events: none;',
    '  transform: translateY(14px) scale(0.94);',
    '  transition: opacity .34s ' + EASE + ', transform .42s ' + EASE + ', width .42s ' + EASE + ', height .42s ' + EASE + ', visibility 0s linear .42s;',
    '}',
    '#' + ROOT_ID + ' .ve-panel.open {',
    '  opacity: 1; visibility: visible; pointer-events: auto;',
    '  transform: translateY(0) scale(1);',
    '  transition: opacity .34s ' + EASE + ', transform .42s ' + EASE + ', width .42s ' + EASE + ', height .42s ' + EASE + ', visibility 0s linear 0s;',
    '}',

    /* ── Expanded (desktop) ── */
    '#' + ROOT_ID + ' .ve-panel.is-expanded {',
    '  bottom: 92px; right: 24px;',
    '  width: min(420px, calc(100vw - 48px));',
    '  height: min(620px, calc(100dvh - 120px));',
    '  max-height: min(620px, calc(100dvh - 120px));',
    '}',
    '#' + ROOT_ID + ' .ve-panel.ltr { direction: ltr; transform-origin: bottom left; }',

    /* Header */
    '#' + ROOT_ID + ' .ve-head {',
    '  position: relative;',
    '  background: rgba(34,31,26,0.92); color: rgba(248,244,238,0.95);',
    '  padding: 16px 18px; display: flex; align-items: center; justify-content: space-between; gap: 12px;',
    '  border-bottom: 1px solid rgba(201,163,90,0.28);',
    '}',
    '#' + ROOT_ID + ' .ve-head::after {',
    '  content: ""; position: absolute; left: 18px; right: 18px; bottom: -1px; height: 1px;',
    '  background: linear-gradient(90deg, transparent, rgba(201,163,90,0.55), transparent);',
    '}',
    '#' + ROOT_ID + ' .ve-brand { display: flex; align-items: center; gap: 12px; min-width: 0; }',
    '#' + ROOT_ID + ' .ve-avatar {',
    '  flex: 0 0 auto; width: 38px; height: 38px; border-radius: 50%;',
    '  display: flex; align-items: center; justify-content: center;',
    '  border: 1px solid rgba(201,163,90,0.6); color: #E8D5A8;',
    '  background: radial-gradient(circle at 35% 30%, #2c2820, #1a1814);',
    '  font-family: "Playfair Display", "Noto Serif Hebrew", serif; font-size: 14px; letter-spacing: 0.5px;',
    '}',
    '#' + ROOT_ID + ' .ve-titles { min-width: 0; }',
    '#' + ROOT_ID + ' .ve-head h3 {',
    '  margin: 0; font-family: "Noto Serif Hebrew", "Playfair Display", serif;',
    '  font-size: 17px; font-weight: 700; color: #E8D5A8; letter-spacing: 0.1px; line-height: 1.25;',
    '}',
    '#' + ROOT_ID + ' .ve-head span {',
    '  display: block; margin-top: 3px; font-size: 12px; color: rgba(248,244,238,0.68);',
    '  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;',
    '}',
    '#' + ROOT_ID + ' .ve-close {',
    '  flex: 0 0 auto; background: rgba(201,163,90,0.06); border: 1px solid rgba(201,163,90,0.4); color: #E8D5A8;',
    '  width: 32px; height: 32px; border-radius: 50%; font-size: 18px; line-height: 1; cursor: pointer; padding: 0;',
    '  display: flex; align-items: center; justify-content: center;',
    '  transition: background .25s ' + EASE + ', border-color .25s ' + EASE + ', transform .25s ' + EASE + ';',
    '}',
    '#' + ROOT_ID + ' .ve-close:hover { background: rgba(201,163,90,0.16); border-color: #E8D5A8; }',
    '#' + ROOT_ID + ' .ve-close:active { transform: scale(0.92); }',
    '#' + ROOT_ID + ' .ve-close:focus-visible { outline: 2px solid #E8D5A8; outline-offset: 2px; }',

    '#' + ROOT_ID + ' .ve-head-actions { display: flex; align-items: center; gap: 6px; flex: 0 0 auto; }',
    '#' + ROOT_ID + ' .ve-expand {',
    '  flex: 0 0 auto; background: rgba(201,163,90,0.06); border: 1px solid rgba(201,163,90,0.4); color: #E8D5A8;',
    '  width: 32px; height: 32px; border-radius: 50%; cursor: pointer; padding: 0;',
    '  display: flex; align-items: center; justify-content: center;',
    '  transition: background .25s ' + EASE + ', border-color .25s ' + EASE + ', transform .25s ' + EASE + ';',
    '}',
    '#' + ROOT_ID + ' .ve-expand svg { width: 15px; height: 15px; stroke: currentColor; fill: none; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }',
    '#' + ROOT_ID + ' .ve-expand .ve-ico-collapse { display: none; }',
    '#' + ROOT_ID + ' .ve-panel.is-expanded .ve-expand .ve-ico-expand { display: none; }',
    '#' + ROOT_ID + ' .ve-panel.is-expanded .ve-expand .ve-ico-collapse { display: block; }',
    '#' + ROOT_ID + ' .ve-expand:hover { background: rgba(201,163,90,0.16); border-color: #E8D5A8; }',
    '#' + ROOT_ID + ' .ve-expand:active { transform: scale(0.92); }',
    '#' + ROOT_ID + ' .ve-expand:focus-visible { outline: 2px solid #E8D5A8; outline-offset: 2px; }',

    /* ── Compact mode: tighter internal spacing ── */
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) { border-radius: 16px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-head { padding: 6px 10px; gap: 6px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-brand { gap: 8px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-avatar { width: 26px; height: 26px; font-size: 10.5px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-head h3 { font-size: 14.5px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-head span { font-size: 11px; margin-top: 1px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-head-actions { gap: 5px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-close, #' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-expand { width: 26px; height: 26px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-close { font-size: 16px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-expand svg { width: 13px; height: 13px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-msgs { padding: 4px 9px; gap: 5px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-msg { max-width: 94%; padding: 5px 9px; font-size: 12.5px; line-height: 1.42; border-radius: 12px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-chips { gap: 5px; margin-top: 0; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-chip { padding: 4px 8px; font-size: 11.5px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-wa-row { padding: 6px 8px 0; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-wa { min-height: 32px; padding: 5px 10px; font-size: 12.5px; border-radius: 10px; gap: 7px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-wa svg { width: 16px; height: 16px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-input { padding: 6px 8px 7px; gap: 6px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-wa-row + .ve-input { padding-top: 6px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-input input { padding: 7px 10px; font-size: 16px; border-radius: 10px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-input button { width: 34px; border-radius: 10px; }',

    /* Messages */
    '#' + ROOT_ID + ' .ve-msgs {',
    '  flex: 1; overflow-y: auto; overscroll-behavior: contain; padding: 18px 16px;',
    '  display: flex; flex-direction: column; gap: 10px;',
    '  background: transparent;',
    '  scrollbar-width: thin; scrollbar-color: rgba(201,163,90,0.45) transparent;',
    '}',
    '#' + ROOT_ID + ' .ve-msgs::-webkit-scrollbar { width: 6px; }',
    '#' + ROOT_ID + ' .ve-msgs::-webkit-scrollbar-thumb { background: rgba(201,163,90,0.45); border-radius: 6px; }',
    '#' + ROOT_ID + ' .ve-msg {',
    '  max-width: 86%; padding: 10px 14px; border-radius: 16px; font-size: 14px; line-height: 1.65;',
    '  white-space: pre-line; overflow-wrap: anywhere;',
    '  animation: ve-msg-in .38s ' + EASE + ' both;',
    '}',
    '#' + ROOT_ID + ' .ve-msg.bot {',
    '  background: #26221c; color: rgba(248,244,238,0.95); align-self: flex-start;',
    '  border: 1px solid rgba(201,163,90,0.2); border-start-start-radius: 6px;',
    '}',
    '#' + ROOT_ID + ' .ve-msg.user {',
    '  background: linear-gradient(135deg, #D4B06A, #C9A35A); color: #1a1814; align-self: flex-end;',
    '  border-start-end-radius: 6px; box-shadow: 0 4px 14px rgba(201,163,90,0.18);',
    '}',
    '@keyframes ve-msg-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }',

    /* Chips */
    '#' + ROOT_ID + ' .ve-chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 2px; animation: ve-msg-in .38s ' + EASE + ' both; }',
    '#' + ROOT_ID + ' .ve-chip {',
    '  border: 1px solid rgba(201,163,90,0.7); background: rgba(34,31,26,0.9); color: #E8D5A8;',
    '  border-radius: 999px; padding: 7px 13px; font-size: 13px; line-height: 1.3; cursor: pointer; font-family: inherit;',
    '  transition: background .25s ' + EASE + ', border-color .25s ' + EASE + ', box-shadow .25s ' + EASE + ', transform .25s ' + EASE + ';',
    '}',
    '#' + ROOT_ID + ' .ve-chip:hover { background: rgba(201,163,90,0.14); border-color: #E8D5A8; box-shadow: 0 0 14px rgba(201,163,90,0.28); transform: translateY(-1px); }',
    '#' + ROOT_ID + ' .ve-chip:active { transform: scale(0.97); }',
    '#' + ROOT_ID + ' .ve-chip:focus-visible { outline: 2px solid #E8D5A8; outline-offset: 2px; }',

    /* Composer */
    '#' + ROOT_ID + ' .ve-input {',
    '  display: flex; gap: 8px; padding: 12px 14px;',
    '  background: rgba(34,31,26,0.94); border-top: 1px solid rgba(201,163,90,0.24);',
    '}',
    '#' + ROOT_ID + ' .ve-input input {',
    '  flex: 1; min-width: 0; background: #1a1814; border: 1px solid rgba(201,163,90,0.32);',
    '  color: rgba(248,244,238,0.95); padding: 11px 14px; border-radius: 12px; font-size: 16px; font-family: inherit;',
    '  transition: border-color .25s ' + EASE + ', box-shadow .25s ' + EASE + ';',
    '}',
    '#' + ROOT_ID + ' .ve-input input::placeholder { color: rgba(248,244,238,0.42); }',
    '#' + ROOT_ID + ' .ve-input input:focus { outline: none; border-color: #C9A35A; box-shadow: 0 0 0 3px rgba(201,163,90,0.18); }',
    '#' + ROOT_ID + ' .ve-input button {',
    '  flex: 0 0 auto; width: 44px; background: #C9A35A; color: #1a1814; border: none; border-radius: 12px;',
    '  display: flex; align-items: center; justify-content: center; cursor: pointer; padding: 0;',
    '  transition: background .25s ' + EASE + ', transform .25s ' + EASE + ', box-shadow .25s ' + EASE + ';',
    '}',
    '#' + ROOT_ID + ' .ve-input button svg { width: 18px; height: 18px; stroke: currentColor; fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }',
    '#' + ROOT_ID + ' .ve-panel:not(.ltr) .ve-input button svg { transform: scaleX(-1); }',
    '#' + ROOT_ID + ' .ve-input button:hover { background: #E8D5A8; box-shadow: 0 0 14px rgba(201,163,90,0.35); }',
    '#' + ROOT_ID + ' .ve-input button:active { transform: scale(0.94); }',
    '#' + ROOT_ID + ' .ve-input button:focus-visible { outline: 2px solid #E8D5A8; outline-offset: 2px; }',

    /* ── WhatsApp send-message link (inside the panel only) ── */
    '#' + ROOT_ID + ' .ve-wa-row {',
    '  padding: 10px 14px 0; background: rgba(34,31,26,0.94);',
    '  border-top: 1px solid rgba(201,163,90,0.24);',
    '}',
    '#' + ROOT_ID + ' .ve-wa {',
    '  display: flex; align-items: center; justify-content: center; gap: 9px;',
    '  width: 100%; min-height: 42px; padding: 9px 16px;',
    '  border-radius: 12px; text-decoration: none;',
    '  background: linear-gradient(180deg, #26221c, #221f1a); color: #E8D5A8;',
    '  border: 1px solid rgba(201,163,90,0.7);',
    '  font-family: inherit; font-size: 14px; font-weight: 600; line-height: 1.3;',
    '  box-shadow: 0 4px 14px rgba(0,0,0,0.28), inset 0 1px 0 rgba(232,213,168,0.08);',
    '  transition: transform .25s ' + EASE + ', border-color .25s ' + EASE + ', box-shadow .25s ' + EASE + ', background .25s ' + EASE + ';',
    '}',
    '#' + ROOT_ID + ' .ve-wa svg { width: 18px; height: 18px; flex: 0 0 auto; fill: #C9A35A; transition: fill .25s ' + EASE + '; }',
    '#' + ROOT_ID + ' .ve-wa:hover {',
    '  transform: translateY(-1px); border-color: #E8D5A8; color: #F3E6C4;',
    '  background: linear-gradient(180deg, #2c2820, #26221c);',
    '  box-shadow: 0 8px 20px rgba(0,0,0,0.34), 0 0 16px rgba(201,163,90,0.32);',
    '}',
    '#' + ROOT_ID + ' .ve-wa:hover svg { fill: #E8D5A8; }',
    '#' + ROOT_ID + ' .ve-wa:active { transform: translateY(0) scale(0.985); }',
    '#' + ROOT_ID + ' .ve-wa:focus-visible { outline: 2px solid #E8D5A8; outline-offset: 2px; }',
    '#' + ROOT_ID + ' .ve-wa-row + .ve-input { border-top: none; padding-top: 10px; }',

    /* ── Mobile ── */
    '@media (max-width: 640px) {',
    '  #' + ROOT_ID + ' .ve-btn { bottom: calc(12px + env(safe-area-inset-bottom)); right: 14px; width: 52px; height: 52px; }',
    /* compact corner card, anchored bottom-right */
    '  #' + ROOT_ID + ' .ve-panel {',
    '    left: auto; right: 12px;',
    '    width: min(290px, calc(100vw - 28px));',
    '    bottom: calc(70px + env(safe-area-inset-bottom));',
    '    height: min(308px, 38dvh);',
    '    max-height: 40dvh;',
    '  }',
    /* expanded: near full width, still a floating card */
    '  #' + ROOT_ID + ' .ve-panel.is-expanded {',
    '    left: auto; right: 12px;',
    '    width: calc(100vw - 24px);',
    '    bottom: calc(80px + env(safe-area-inset-bottom));',
    '    height: min(600px, calc(100dvh - 104px - env(safe-area-inset-bottom)));',
    '    max-height: min(600px, calc(100dvh - 104px - env(safe-area-inset-bottom)));',
    '    border-radius: 18px;',
    '  }',
    '  #' + ROOT_ID + ' .ve-panel.is-expanded .ve-head { padding: 14px 16px; }',
    '  #' + ROOT_ID + ' .ve-panel.is-expanded .ve-msgs { padding: 16px 14px; }',
    /* expanded card reaches the left edge: keep send + WhatsApp clear of the accessibility button */
    '  #' + ROOT_ID + ' .ve-panel.is-expanded .ve-input { padding-left: 58px; }',
    '  #' + ROOT_ID + ' .ve-panel.is-expanded .ve-wa-row { padding-left: 58px; }',
    '}',

    /* ── Labelled launcher and a calmer, readable conversation ── */
    '#' + ROOT_ID + ' .ve-btn { width: auto; min-width: 52px; border-radius: 27px; height: 54px; padding: 0 52px 0 22px; }',
    '#' + ROOT_ID + ' .ve-btn::after { border-radius: 33px; }',
    '#' + ROOT_ID + ' .ve-btn .ve-ico { inset: 0 0 0 auto; width: 54px; }',
    '#' + ROOT_ID + ' .ve-lbl { font-family: "Noto Serif Hebrew", Georgia, serif; font-size: 17px; font-weight: 600; line-height: 1; white-space: nowrap; color: #F3E6C4; }',
    '#' + ROOT_ID + ' .ve-btn.is-open { width: 54px; padding: 0; } #' + ROOT_ID + ' .ve-btn.is-open .ve-lbl { display: none; }',
    '#' + ROOT_ID + ' .ve-panel, #' + ROOT_ID + ' .ve-panel button, #' + ROOT_ID + ' .ve-panel input { font-family: "Noto Serif Hebrew", Georgia, serif; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) { width: min(360px, calc(100vw - 28px)); height: min(500px, 66dvh); max-height: 66dvh; bottom: calc(82px + env(safe-area-inset-bottom)); border-radius: 18px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-head { padding: 14px 16px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-avatar { width: 36px; height: 36px; font-size: 13px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-head h3 { font-size: 18px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-head span { font-size: 13px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-close, #' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-expand { width: 32px; height: 32px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-msgs { padding: 18px 16px; gap: 12px; }',
    '#' + ROOT_ID + ' .ve-panel .ve-msg, #' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-msg { max-width: 88%; padding: 11px 15px; font-size: 16px; line-height: 1.6; border-radius: 16px; }',
    '#' + ROOT_ID + ' .ve-panel .ve-msg.bot { border-color: transparent; background: #2b261f; border-start-start-radius: 5px; }',
    '#' + ROOT_ID + ' .ve-panel .ve-msg.user { border-start-end-radius: 5px; box-shadow: none; }',
    '#' + ROOT_ID + ' .ve-panel .ve-chips { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }',
    '#' + ROOT_ID + ' .ve-panel .ve-chip, #' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-chip { min-height: 44px; padding: 8px 10px; font-size: 15px; border-radius: 12px; background: none; border-color: rgba(201,163,90,.5); }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-wa-row { padding: 12px 14px 0; }',
    '#' + ROOT_ID + ' .ve-panel .ve-wa, #' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-wa { min-height: 36px; padding: 4px 8px; font-size: 15px; font-weight: 500; background: none; border: 0; box-shadow: none; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-input { padding: 8px 14px 14px; gap: 8px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-input input { padding: 11px 14px; border-radius: 12px; }',
    '#' + ROOT_ID + ' .ve-panel:not(.is-expanded) .ve-input button { width: 46px; border-radius: 12px; }',
    '@media (max-width: 640px) { #' + ROOT_ID + ' .ve-btn { width: auto; height: 54px; } #' + ROOT_ID + ' .ve-btn.is-open { width: 54px; } }',

    /* ── Reduced motion ── */
    '@media (prefers-reduced-motion: reduce) {',
    '  #' + ROOT_ID + ' .ve-panel, #' + ROOT_ID + ' .ve-panel.open { transition: none; transform: none; }',
    '  #' + ROOT_ID + ' .ve-expand { transition: none; }',
    '  #' + ROOT_ID + ' .ve-btn, #' + ROOT_ID + ' .ve-btn::after, #' + ROOT_ID + ' .ve-ico, #' + ROOT_ID + ' .ve-chip, #' + ROOT_ID + ' .ve-close, #' + ROOT_ID + ' .ve-input button, #' + ROOT_ID + ' .ve-wa, #' + ROOT_ID + ' .ve-wa svg { transition: none; }',
    '  #' + ROOT_ID + ' .ve-msg, #' + ROOT_ID + ' .ve-chips { animation: none; }',
    '  #' + ROOT_ID + ' .ve-btn:hover, #' + ROOT_ID + ' .ve-btn:active, #' + ROOT_ID + ' .ve-chip:hover, #' + ROOT_ID + ' .ve-wa:hover, #' + ROOT_ID + ' .ve-wa:active { transform: none; }',
    '}'
  ].join('\n');

  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  var root = document.createElement('div');
  root.id = ROOT_ID;
  root.innerHTML =
    '<button class="ve-btn" type="button" aria-label="צ\'אט" aria-haspopup="dialog" aria-expanded="false" aria-controls="ve-chat-panel">' +
      '<span class="ve-ico ve-ico-chat" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></span>' +
      '<span class="ve-lbl" dir="auto">סוכן AI</span>' +
      '<span class="ve-ico ve-ico-close" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></span>' +
    '</button>' +
    '<div class="ve-panel" id="ve-chat-panel" role="dialog" aria-label="העוזר של ViewEstate" aria-hidden="true">' +
      '<div class="ve-head">' +
        '<div class="ve-brand">' +
          '<div class="ve-avatar" aria-hidden="true">VE</div>' +
          '<div class="ve-titles"><h3></h3><span></span></div>' +
        '</div>' +
        '<div class="ve-head-actions">' +
          '<button class="ve-expand" type="button" aria-label="הרחב צ\'אט" title="הרחב צ\'אט" aria-pressed="false">' +
            '<svg class="ve-ico-expand" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>' +
            '<svg class="ve-ico-collapse" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14h6v6"/><path d="M20 10h-6V4"/><path d="M14 10l7-7"/><path d="M3 21l7-7"/></svg>' +
          '</button>' +
          '<button class="ve-close" type="button" aria-label="סגור">×</button>' +
        '</div>' +
      '</div>' +
      '<div class="ve-msgs"></div>' +
      '<div class="ve-wa-row">' +
        '<a class="ve-wa" target="_blank" rel="noopener noreferrer">' +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413z"/><path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2 22l4.944-1.418A9.953 9.953 0 0 0 12 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18.2c-1.49 0-2.95-.4-4.226-1.157l-.303-.18-2.934.842.783-2.86-.197-.313A8.16 8.16 0 0 1 3.8 12c0-4.522 3.678-8.2 8.2-8.2s8.2 3.678 8.2 8.2-3.678 8.2-8.2 8.2z"/></svg>' +
          '<span class="ve-wa-label">שלח הודעה בוואטסאפ</span>' +
        '</a>' +
      '</div>' +
      '<div class="ve-input">' +
        '<input type="text" autocomplete="off">' +
        '<button type="button" aria-label="שלח"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/></svg></button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(root);

  var btn = root.querySelector('.ve-btn');
  var panel = root.querySelector('.ve-panel');
  var closeBtn = root.querySelector('.ve-close');
  var expandBtn = root.querySelector('.ve-expand');
  var msgs = root.querySelector('.ve-msgs');
  var input = root.querySelector('.ve-input input');
  var sendBtn = root.querySelector('.ve-input button');
  var title = root.querySelector('.ve-head h3');
  var subtitle = root.querySelector('.ve-head span');
  var waLink = root.querySelector('.ve-wa');
  var waLabel = root.querySelector('.ve-wa-label');
  var greeted = false;

  function currentProp() {
    return agent.getCurrentProperty ? agent.getCurrentProperty() : agent.currentProperty();
  }

  function whatsappPhone() {
    var raw = (typeof window !== 'undefined' && window.VE_WHATSAPP_PHONE) || WHATSAPP_PHONE || '';
    return String(raw).replace(/\D/g, '');
  }

  function updateWhatsAppLink() {
    if (!waLink) return;
    var p = currentProp();
    var en = isEn();
    var title = p ? (p.name || p.name_en || '') : '';
    var text;
    if (en) {
      var titleEn = p ? (p.name_en || p.name || '') : '';
      text = titleEn ? 'Hi, I would like more details about ' + titleEn : 'Hi, I would like more details about a property on ViewEstate';
    } else {
      text = title ? 'היי, אשמח לפרטים נוספים על ' + title : 'היי, אשמח לפרטים נוספים על נכס ב-ViewEstate';
    }
    waLink.href = 'https://wa.me/' + whatsappPhone() + '?text=' + encodeURIComponent(text);
    waLabel.textContent = en ? 'Talk to Doron on WhatsApp' : 'לשיחה עם דורון בוואטסאפ';
  }

  function updateExpandButton() {
    if (!expandBtn) return;
    var expanded = panel.classList.contains('is-expanded');
    var en = isEn();
    var label = expanded ? (en ? 'Collapse chat' : 'כווץ צ\'אט') : (en ? 'Expand chat' : 'הרחב צ\'אט');
    expandBtn.setAttribute('aria-label', label);
    expandBtn.setAttribute('title', label);
    expandBtn.setAttribute('aria-pressed', expanded ? 'true' : 'false');
  }

  function setExpanded(expanded) {
    panel.classList.toggle('is-expanded', !!expanded);
    updateExpandButton();
    msgs.scrollTop = msgs.scrollHeight;
  }

  function refreshChrome() {
    var p = currentProp();
    var en = isEn();
    updateWhatsAppLink();
    panel.classList.toggle('ltr', en);
    title.textContent = en ? 'AI agent' : 'סוכן AI';
    root.querySelector('.ve-lbl').textContent = en ? 'AI agent' : 'סוכן AI';
    subtitle.textContent = p ? (en && p.name_en ? p.name_en : p.name) : (en ? 'Property' : 'נכס');
    input.placeholder = en ? 'Write a question' : 'כתבו שאלה';
    panel.setAttribute('aria-label', en ? 'AI agent' : 'סוכן AI');
    closeBtn.setAttribute('aria-label', en ? 'Close' : 'סגור');
    updateExpandButton();
    sendBtn.setAttribute('aria-label', en ? 'Send' : 'שלח');
    if (btn) {
      var open = panel.classList.contains('open');
      btn.setAttribute('aria-label', en ? (open ? 'Close chat' : 'AI agent, open chat') : (open ? 'סגירת הצ\'אט' : 'סוכן AI, פתיחת צ\'אט'));
    }
  }

  function addMsg(text, who) {
    var d = document.createElement('div');
    d.className = 've-msg ' + who;
    d.textContent = text;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
    return d;
  }

  function addChips(custom) {
    var p = currentProp();
    var prompts = custom && custom.length ? custom : (agent.getQuickPrompts ? agent.getQuickPrompts(p) : []);
    if (!prompts.length) return;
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

  function ask(text) {
    text = String(text || '').trim();
    if (!text) return;
    addMsg(text, 'user');
    var res = agent.reply(text, currentProp());
    addMsg(res.text, 'bot');
    if (res.chips && res.chips.length) addChips(res.chips);
    else if (res.leadCompleted) addChips();
    if (res.sending) {
      var en = isEn();
      res.sending.then(function (ok) {
        if (ok) {
          addMsg(en ? 'Your details were sent to Doron. He will get back to you.' : 'הפרטים נשלחו לדורון, והוא יחזור אליכם.', 'bot');
        } else {
          waLink.href = 'https://wa.me/' + whatsappPhone() + '?text=' + encodeURIComponent(res.leadSummary);
          addMsg(en ? 'One last step: tap the WhatsApp button below to send these details to Doron. The message is ready.' : 'נשאר צעד אחד: לחצו על כפתור הוואטסאפ למטה כדי לשלוח את הפרטים לדורון. ההודעה כבר מוכנה.', 'bot');
        }
      });
    }
    track('chat_message', { property_id: currentProp() && currentProp().id, buyingIntent: !!res.buyingIntent });
  }

  function greetIfNeeded() {
    if (greeted) return;
    greeted = true;
    refreshChrome();
    var p = currentProp();
    addMsg(agent.getGreeting ? agent.getGreeting(p) : agent.reply('שלום', p).text, 'bot');
    addChips();
    msgs.scrollTop = 0;
  }

  function toggle(open) {
    var next = open !== undefined ? open : !panel.classList.contains('open');
    panel.classList.toggle('open', next);
    panel.setAttribute('aria-hidden', next ? 'false' : 'true');
    if (btn) {
      btn.classList.toggle('is-open', next);
      btn.setAttribute('aria-expanded', next ? 'true' : 'false');
    }
    if (next) {
      setExpanded(false);
      greetIfNeeded();
      refreshChrome();
      track('chat_open', { property_id: currentProp() && currentProp().id });
    } else {
      refreshChrome();
      if (btn && panel.contains(document.activeElement)) btn.focus({ preventScroll: true });
    }
  }

  if (btn) btn.addEventListener('click', function () { toggle(); });

  closeBtn.addEventListener('click', function () { toggle(false); });
  if (expandBtn) expandBtn.addEventListener('click', function () {
    setExpanded(!panel.classList.contains('is-expanded'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panel.classList.contains('open')) toggle(false);
  });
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

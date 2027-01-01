/* ============================================================
   ViewEstate — סרטון "מהשלט ברחוב לדף הנכס" בדף הבית
   ------------------------------------------------------------
   סצנה מצוירת בקוד (canvas): אדם הולך ברחוב, רואה את השלט
   במרפסת, סורק, ודף הנכס נפתח. פרטי הנכס נלקחים מ-data.js.
   כל פריים מחושב מהזמן t בלבד, כך שאפשר לקפוץ לכל רגע.
   היחידות בסצנה הן מטרים: y=0 קו הבניין, y שלילי למעלה.
   ============================================================ */
(function () {
  'use strict';
  var root = document.getElementById('scanFilm');
  if (!root) return;
  var cv = root.querySelector('canvas'), cx = cv.getContext('2d'), vid = root.querySelector('video');
  var steps = [].slice.call(root.querySelectorAll('.sf-step')), btn = root.querySelector('.sf-pause');
  /* T0: הסרט נפתח כשהאיש כבר קרוב לשלט, כדי לא לחכות להליכה */
  var T = 24, T0 = 3.4, STEP = [T0, 8, 14.9, 18.9];
  var D = window.VIEWESTATE_DATA || {}, P = (D.properties || [])[0] || {};
  var nameA = String(P.name || 'הדירה').split(/,\s*/), price = P.price ? Number(P.price).toLocaleString('en-US') + ' ₪' : '';
  var SERIF = '"Noto Serif Hebrew",Georgia,serif', GOLD = '#C9A35A', PALE = '#E8D5A8', INK = '#1a1814';
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- כלים ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function ss(a, b, t) { t = clamp((t - a) / (b - a), 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }
  function out(a, b, t) { t = clamp((t - a) / (b - a), 0, 1); return 1 - Math.pow(1 - t, 4); }
  function rng(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function lin(c, x0, y0, x1, y1, st) { var g = c.createLinearGradient(x0, y0, x1, y1); for (var i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]); return g; }
  function rad(c, x, y, r, st) { var g = c.createRadialGradient(x, y, 0, x, y, r); for (var i = 0; i < st.length; i += 2) g.addColorStop(st[i], st[i + 1]); return g; }
  function layer(w, h) { var c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  function text(c, s, x, y, size, col, w, al, fam) { c.font = (w || 500) + ' ' + size + 'px ' + (fam || SERIF); c.fillStyle = col; c.textAlign = al || 'right'; c.direction = 'rtl'; c.fillText(s, x, y); }
  function cover(c, im, iw, ih, x, y, w, h, z, fx) { var s = Math.max(w / iw, h / ih) * (z || 1), sw = w / s, sh = h / s; c.drawImage(im, (iw - sw) * (fx == null ? .5 : fx), (ih - sh) / 2, sw, sh, x, y, w, h); }
  function wordmark(c, x, y, size) { c.font = '700 ' + size + 'px "Playfair Display",Georgia,serif'; c.direction = 'ltr'; c.textAlign = 'left'; c.fillStyle = GOLD; c.fillText('VIEW', x, y); var w = c.measureText('VIEW').width; c.fillStyle = '#F4F1EC'; c.fillText('ESTATE', x + w, y); return w + c.measureText('ESTATE').width; }

  /* ---------- השלט: בגובה מעקה המרפסת בדיוק (מ-4.59 עד 3.5 מטר) ---------- */
  /* התמונה היא השלט שהודפס (200 על 100 ס"מ); QX,QY,QS = הכרטיס הלבן של הקוד בתוכו */
  var SG = { x: -3.99, y: -4.59, w: 2.18, h: 1.09 }, QX = SG.x + 1.282, QY = SG.y + .157, QS = .775;
  var signIm = new Image(), signOk = false; signIm.onload = function () { signOk = true; dirty = true; if (ready && !playing) frame(t); }; signIm.src = 'images/sign-balcony.webp?v=1';
  function sign(c, lit) {
    c.save(); c.translate(SG.x, SG.y); c.scale(.01, .01); var W = 218, H = 109;
    c.fillStyle = '#0f0d0a'; c.fillRect(-1.5, -1.5, W + 3, H + 3);
    c.fillStyle = '#1d120b'; c.fillRect(0, 0, W, H);
    if (signOk) { c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(signIm, 0, 0, W, H); }
    if (lit > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = lin(c, 0, 0, 0, H, [0, 'rgba(255,214,140,' + .05 * lit + ')', 1, 'rgba(255,200,120,0)']); c.fillRect(0, 0, W, H); }
    c.restore();
  }

  /* ---------- שכבות קבועות: מצוירות פעם אחת ---------- */
  var BX = -15, BW = 31, BH = 11, PM = 92, build, far, tree, lampL, noise;
  function windowLit(c, x, y, w, h, r, on) {
    c.fillStyle = '#0c0a08'; c.fillRect(x - .05, y - .05, w + .1, h + .1);
    if (on) {
      var warm = r() < .75;
      c.fillStyle = lin(c, 0, y, 0, y + h, warm ? [0, '#ffdf9f', .5, '#e9ac58', 1, '#a96a2c'] : [0, '#e9dfc4', 1, '#a58c62']); c.fillRect(x, y, w, h);
      c.fillStyle = 'rgba(60,34,14,.55)';
      if (r() < .6) { c.fillRect(x + w * .1, y + h * .62, w * .42, h * .38); c.fillRect(x + w * .1, y + h * .5, w * .08, h * .3); }
      if (r() < .6) { var lx = x + w * (.62 + r() * .2); c.fillStyle = '#3b2411'; c.fillRect(lx - .008, y, .016, h * .22); c.fillStyle = '#fff2cf'; c.beginPath(); c.moveTo(lx - .14, y + h * .32); c.lineTo(lx + .14, y + h * .32); c.lineTo(lx + .06, y + h * .2); c.lineTo(lx - .06, y + h * .2); c.fill(); }
      var cw = w * (.1 + r() * .14); c.fillStyle = 'rgba(255,240,208,.42)'; c.fillRect(x, y, cw, h); c.fillRect(x + w - cw, y, cw, h);
      c.fillStyle = 'rgba(120,80,40,.25)'; for (var i = 0; i < 4; i++) { c.fillRect(x + cw * i / 4, y, .012, h); c.fillRect(x + w - cw * i / 4, y, .012, h); }
    } else { c.fillStyle = lin(c, x, y, x + w, y + h, [0, '#2a2a2c', .5, '#17171a', 1, '#201d1a']); c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,.04)'; c.beginPath(); c.moveTo(x + w * .2, y); c.lineTo(x + w * .5, y); c.lineTo(x + w * .2, y + h); c.lineTo(x, y + h); c.lineTo(x, y + h * .6); c.fill(); }
    c.fillStyle = '#14110d'; c.fillRect(x + w / 2 - .025, y, .05, h);
  }
  function plant(c, x, y, s, r) { c.strokeStyle = '#2c3a22'; for (var i = 0; i < 16; i++) { var a = -Math.PI / 2 + (r() - .5) * 2.3, l = s * (.5 + r() * .6); c.lineWidth = .022; c.strokeStyle = r() < .4 ? '#4c5a30' : '#26321e'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * .5, y + Math.sin(a) * l, x + Math.cos(a) * l * 1.1, y + Math.sin(a) * l * .75); c.stroke(); } c.fillStyle = '#4a3826'; c.fillRect(x - .13, y - .02, .26, .24); }
  function makeBuild() {
    build = layer(BW * PM, BH * PM); var c = build.getContext('2d'), r = rng(77), i, f; c.scale(PM, PM); c.translate(-BX, BH);
    /* אבן */
    c.fillStyle = lin(c, 0, -BH, 0, 0, [0, '#2c261f', .55, '#3a3128', 1, '#4a3c2d']); c.fillRect(BX, -BH, BW, BH);
    for (var y = -BH; y < -3.3; y += .42) for (var x = BX + (Math.round(y / .42) % 2 ? .45 : 0); x < BX + BW; x += .9) { c.fillStyle = 'rgba(' + (r() < .5 ? '255,226,180' : '0,0,0') + ',' + r() * .055 + ')'; c.fillRect(x, y, .885, .405); }
    c.fillStyle = 'rgba(0,0,0,.22)'; for (y = -BH; y < -3.3; y += .42) c.fillRect(BX, y, BW, .012);
    /* פסי צל אנכיים בין הדירות */
    for (i = 0; i < 6; i++) { x = BX + .2 + i * 5.4; c.fillStyle = '#1d1914'; c.fillRect(x - .22, -BH, .44, BH - 3.4); c.fillStyle = 'rgba(232,200,140,.12)'; c.fillRect(x + .2, -BH, .025, BH - 3.4); }
    /* קומות: חלונות ומרפסות. מרפסת השלט: x מ -5 עד -.8 */
    for (f = 0; f < 3; f++) for (i = 0; i < 6; i++) {
      var bx = -5.05 + (i - 2) * 5.4, fy = -3.5 - f * 3.05, own = (i === 2 && f === 0);
      windowLit(c, bx + .35, fy - 2.45, 3.3, 2.45, r, own || r() < .56);
      /* אור תקרה במרפסת */
      c.fillStyle = lin(c, 0, fy - 2.9, 0, fy - 1.2, [0, 'rgba(255,205,130,.34)', 1, 'rgba(255,205,130,0)']); c.fillRect(bx, fy - 2.75, 4.25, 1.7);
      plant(c, bx + 3.95, fy - .2, .8, r); if (r() < .6) plant(c, bx + .15, fy - .2, .55, r);
      /* רצפת מרפסת */
      c.fillStyle = lin(c, 0, fy, 0, fy + .3, [0, '#8a7454', .25, '#5e4e39', 1, '#2a231a']); c.fillRect(bx - .15, fy, 4.6, .27);
      c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(bx - .15, fy + .27, 4.6, .3);
      /* מעקה זכוכית */
      c.fillStyle = lin(c, bx, fy - 1, bx + 4, fy, [0, 'rgba(190,210,205,.17)', .5, 'rgba(120,140,138,.08)', 1, 'rgba(210,220,210,.18)']); c.fillRect(bx - .1, fy - 1.05, 4.5, 1.05);
      c.fillStyle = '#c4a56b'; c.fillRect(bx - .12, fy - 1.09, 4.54, .045); c.fillStyle = '#15120e'; for (var k = 0; k < 4; k++) c.fillRect(bx - .1 + k * 1.48, fy - 1.05, .035, 1.05);
    }
    /* חזית מסחרית */
    c.fillStyle = '#16120e'; c.fillRect(BX, -3.22, BW, 3.22);
    c.fillStyle = lin(c, 0, -3.3, 0, -2.85, [0, '#6b563a', .15, '#3a2f22', 1, '#1d1812']); c.fillRect(BX, -3.3, BW, .42);
    for (i = 0; i < 9; i++) {
      x = BX + .3 + i * 3.5; var hue = [['#f2c37a', '#a8682c'], ['#f0d3a0', '#a0713c'], ['#e9b56c', '#93571f']][i % 3];
      c.fillStyle = lin(c, 0, -2.8, 0, -.25, [0, hue[0], .5, hue[1], .8, '#4e2f15', 1, '#2c1a0c']); c.fillRect(x, -2.8, 3.1, 2.5); for (var sp = 0; sp < 3; sp++) { c.fillStyle = rad(c, x + .5 + sp * 1.05, -2.7, 1.15, [0, 'rgba(255,240,205,.75)', .2, 'rgba(255,220,160,.28)', 1, 'rgba(255,210,140,0)']); c.fillRect(x, -2.8, 3.1, 1.4); }
      c.fillStyle = 'rgba(50,28,12,.6)';
      if (i % 3 === 0) { for (k = 0; k < 3; k++) { c.fillRect(x + .15, -2.25 + k * .55, 1.5, .05); for (var q = 0; q < 9; q++) { c.fillStyle = ['#5a3316', '#7d4c22', '#3c2614', '#93683a'][Math.floor(r() * 4)]; var bh = .16 + r() * .22; c.fillRect(x + .2 + q * .16, -2.25 + k * .55 - bh, .1, bh); } c.fillStyle = 'rgba(50,28,12,.6)'; } c.fillRect(x + 2, -1.25, .9, .95); }
      else if (i % 3 === 1) { for (k = 0; k < 2; k++) { var tx = x + .7 + k * 1.4; c.fillRect(tx - .35, -1.12, .7, .05); c.fillRect(tx - .025, -1.1, .05, .8); if (i === 4 && !k) continue; var pd = k ? 1 : -1, hxx = tx + pd * .52; c.beginPath(); c.ellipse(hxx, -1.5, .095, .12, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(hxx - .05, -1.4); c.lineTo(hxx + .05, -1.4); c.quadraticCurveTo(hxx + .2, -1.36, hxx + .2, -1.1); c.lineTo(hxx + .17, -.62); c.lineTo(hxx - .17, -.62); c.lineTo(hxx - .2, -1.1); c.quadraticCurveTo(hxx - .2, -1.36, hxx - .05, -1.4); c.fill(); c.lineWidth = .085; c.lineCap = 'round'; c.strokeStyle = c.fillStyle; c.beginPath(); c.moveTo(hxx - pd * .12, -1.25); c.lineTo(hxx - pd * .2, -1.02); c.lineTo(tx + pd * .12, -1.16); c.stroke(); c.fillRect(tx - .04 + pd * .1, -1.22, .08, .1); c.fillRect(hxx + pd * .16, -1.15, .04, .85); c.fillStyle = '#fff6df'; c.beginPath(); c.arc(tx, -2.35, .1, 0, 7); c.fill(); c.fillStyle = 'rgba(50,28,12,.6)'; c.fillRect(tx - .01, -2.8, .02, .4); } }
      else { c.fillStyle = '#2b1a0d'; c.fillRect(x + .2, -2.02, 2.7, .03); c.fillRect(x + .24, -2.02, .03, 1.72); c.fillRect(x + 2.84, -2.02, .03, 1.72); for (k = 0; k < 17; k++) { var gx = x + .38 + k * .148, gl = .62 + r() * .5; if (k === 8 || k === 9) continue; c.fillStyle = ['#4a2c18', '#7c5731', '#2d2018', '#a07b4e', '#59402a', '#38302b'][Math.floor(r() * 6)]; c.beginPath(); c.moveTo(gx - .015, -1.98); c.lineTo(gx + .015, -1.98); c.quadraticCurveTo(gx + .075, -1.93, gx + .075, -1.82); c.lineTo(gx + .085, -1.95 + gl); c.lineTo(gx - .085, -1.95 + gl); c.lineTo(gx - .075, -1.82); c.quadraticCurveTo(gx - .075, -1.93, gx - .015, -1.98); c.fill(); } c.fillStyle = '#3a2412'; c.fillRect(x + .5, -.62, 2.1, .06); c.fillRect(x + .6, -.6, .05, .3); c.fillRect(x + 2.45, -.6, .05, .3); }
      c.fillStyle = 'rgba(255,255,255,.05)'; c.beginPath(); c.moveTo(x + .5, -2.8); c.lineTo(x + 1.1, -2.8); c.lineTo(x + .3, -.3); c.lineTo(x - 0, -.3); c.lineTo(x, -.9); c.fill();
      c.fillStyle = '#0e0b08'; c.fillRect(x - .06, -2.86, 3.22, .07); c.fillRect(x + 1.52, -2.8, .06, 2.5); c.fillRect(x, -.32, 3.1, .32);
      c.fillStyle = 'rgba(201,163,90,.8)'; c.fillRect(x + .9, -3.1, 1.3, .035);
    }
    /* שכנת החשכה בראש הבניין */
    c.fillStyle = lin(c, 0, -BH, 0, -6.4, [0, 'rgba(14,11,8,.72)', 1, 'rgba(14,11,8,0)']); c.fillRect(BX, -BH, BW, 4.6);
  }
  function makeTree() {
    tree = layer(640, 800); var c = tree.getContext('2d'), r = rng(9), i; c.translate(320, 790);
    c.strokeStyle = '#120e0a'; c.lineCap = 'round';
    (function br(x, y, a, l, w) { var x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * .5 + 6, y + Math.sin(a) * l * .5, x2, y2); c.stroke(); if (w > 3) { br(x2, y2, a - .3 - r() * .3, l * .66, w * .62); br(x2, y2, a + .28 + r() * .3, l * .7, w * .6); } })(0, 0, -Math.PI / 2, 300, 24);
    for (i = 0; i < 2600; i++) { var a = r() * 6.283, d = Math.sqrt(r()), x = Math.cos(a) * d * 270 * (1 - .12 * Math.sin(a * 5)), y = -540 + Math.sin(a) * d * 215 * (1 + .1 * Math.sin(a * 4)); var lit = clamp((x / 270 + (y + 540) / 215) * .5 + r() * .5 - .15, 0, 1); c.fillStyle = 'rgb(' + [Math.round(20 + 92 * lit), Math.round(22 + 74 * lit), Math.round(13 + 28 * lit)] + ')'; c.save(); c.translate(x, y); c.rotate(r() * 6.3); c.beginPath(); c.ellipse(0, 0, 11 + r() * 6, 5 + r() * 2, 0, 0, 7); c.fill(); c.restore(); }
  }
  function makeNoise() { noise = layer(160, 160); var c = noise.getContext('2d'), d = c.createImageData(160, 160), r = rng(5); for (var i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = r() * 255; d.data[i + 3] = 9; } c.putImageData(d, 0, 0); }

  /* ---------- הליכה: זוויות מפרקים לאורך צעד, עם נעילת כף הרגל לקרקע ---------- */
  var HIP = [[0, 27], [.12, 22], [.3, 3], [.5, -13], [.62, -6], [.75, 17], [.88, 29]], KNE = [[0, 4], [.12, 17], [.3, 7], [.46, 8], [.6, 40], [.72, 61], [.86, 26], [.96, 3]], FOT = [[0, 20], [.09, 0], [.38, 0], [.5, -24], [.61, -56], [.76, -18], [.9, 16]];
  function key(K, p) { p = p - Math.floor(p); var n = K.length, i = 0; while (i < n && K[i][0] <= p) i++; function g(j) { var q = Math.floor(j / n), m = ((j % n) + n) % n; return [K[m][0] + q, K[m][1]]; } var a = g(i - 2), b = g(i - 1), c = g(i), d = g(i + 1), u = (p - b[0]) / (c[0] - b[0]), m1 = (c[1] - a[1]) / (c[0] - a[0]) * (c[0] - b[0]), m2 = (d[1] - b[1]) / (d[0] - b[0]) * (c[0] - b[0]); return (2 * u * u * u - 3 * u * u + 1) * b[1] + (u * u * u - 2 * u * u + u) * m1 + (3 * u * u - 2 * u * u * u) * c[1] + (u * u * u - u * u) * m2; }
  var RD = Math.PI / 180, TH = .45, SH = .43;
  function leg(p, a, rest) {
    var h = lerp(rest, key(HIP, p), a) * RD, k = lerp(3, key(KNE, p), a) * RD, f = lerp(0, key(FOT, p), a) * RD, kx = Math.sin(h) * TH, ky = Math.cos(h) * TH, s = h - k, ax = kx + Math.sin(s) * SH, ay = ky + Math.cos(s) * SH;
    var hx = ax - .07 * Math.cos(f) + .075 * Math.sin(f), hy = ay + .07 * Math.sin(f) + .075 * Math.cos(f), tx = ax + .17 * Math.cos(f) + .075 * Math.sin(f), ty = ay - .17 * Math.sin(f) + .075 * Math.cos(f);
    return { kx: kx, ky: ky, ax: ax, ay: ay, f: f, hx: hx, hy: hy, tx: tx, ty: ty, low: Math.max(hy, ty), cx: hy > ty ? hx : tx };
  }
  var WALK = [], HZ = 120, X0 = 6.9;
  (function () { var ph = .1, x = 0, prev = null; for (var i = 0; i <= T * HZ; i++) { var t = i / HZ, a = 1 - ss(4.9, 6.1, t), v = .93 * (1 - ss(5.1, 6.15, t)); ph += v / HZ; var A = leg(ph, a, 5), B = leg(ph + .5, a, -5), st = A.low > B.low ? A : B, id = A.low > B.low ? 0 : 1; if (prev) { var q = leg(prev.ph + (id ? .5 : 0), prev.a, id ? -5 : 5), qc = Math.abs(st.cx - q.cx) > .1 ? 0 : q.cx - st.cx; x += Math.max(0, qc); } WALK.push({ ph: ph, a: a, x: x }); prev = { ph: ph, a: a }; } })();
  /* הגוף מתקדם ברצף, והמצלמה נוסעת במהירות אחידה: בלי זה כל צעד מזיז את כל הרחוב */
  (function () {
    function soft(k, r) { var n = WALK.length, s = [0], i, o = []; for (i = 0; i < n; i++) s.push(s[i] + WALK[i][k]); for (i = 0; i < n; i++) { var q = Math.min(r, i, n - 1 - i); o.push((s[i + q + 1] - s[i - q]) / (2 * q + 1)); } return o; }
    var b, k;
    /* גובה האגן: בלי החלקה הגוף נופל בפריים אחד בכל החלפת רגל */
    WALK.forEach(function (w) { w.h = -Math.max(leg(w.ph, w.a, 5).low, leg(w.ph + .5, w.a, -5).low); });
    for (k = 0; k < 2; k++) { b = soft('h', 9); WALK.forEach(function (w, i) { w.h = b[i]; }); b = soft('x', 14); WALK.forEach(function (w, i) { w.x = b[i]; }); }
    b = soft('x', 65); WALK.forEach(function (w, i) { w.c = b[i]; }); b = soft('c', 30); WALK.forEach(function (w, i) { w.c = b[i]; });
  })();
  var XEND = X0 - WALK[WALK.length - 1].x;
  function walkAt(t) { var i = clamp(t * HZ, 0, WALK.length - 1.001), j = Math.floor(i), k = i - j, a = WALK[j], b = WALK[j + 1]; return { ph: lerp(a.ph, b.ph, k), a: lerp(a.a, b.a, k), h: lerp(a.h, b.h, k), x: X0 - lerp(a.x, b.x, k), c: X0 - lerp(a.c, b.c, k) }; }

  function limb(c, x0, y0, w0, x1, y1, w1) { var a = Math.atan2(y1 - y0, x1 - x0), s = Math.sin(a), k = Math.cos(a); c.beginPath(); c.moveTo(x0 + s * w0, y0 - k * w0); c.lineTo(x1 + s * w1, y1 - k * w1); c.arc(x1, y1, w1, a - Math.PI / 2, a + Math.PI / 2); c.lineTo(x0 - s * w0, y0 + k * w0); c.arc(x0, y0, w0, a + Math.PI / 2, a - Math.PI / 2); c.fill(); }
  /* הדמות פונה ימינה במערכת שלה, והקריאה הופכת אותה שמאלה */
  function man(c, t, shade) {
    var w = walkAt(t), A = leg(w.ph, w.a, 5), B = leg(w.ph + .5, w.a, -5), hip = w.h, up = ss(5.5, 6.4, t), lift = ss(6.8, 7.9, t), breathe = Math.sin(t * 1.7) * .004 * (1 - w.a);
    var lean = lerp(-.02, .055, w.a), shY = hip - .53 - breathe, shX = Math.sin(lean) * .53, sw = Math.cos((w.ph - .03) * 6.283) * w.a;
    c.save(); c.translate(w.x, .42); c.scale(-1, 1); c.lineJoin = 'round';
    /* צל */
    if (!shade) { c.save(); c.scale(1, .16); c.fillStyle = rad(c, 0, .1, .62, [0, 'rgba(0,0,0,.62)', 1, 'rgba(0,0,0,0)']); c.fillRect(-.8, -.7, 1.6, 1.6); c.restore(); }
    var pants = shade || '#1f2430', pantsB = shade || '#141821', coat = shade || '#6d5236', coatD = shade || '#3e2e1f', skin = shade || '#c98f66', skinD = shade || '#8e5d3e', shoe = shade || '#e9e2d6', shoeB = shade || '#948b7e';
    function drawLeg(L, col, sc) {
      c.fillStyle = col; limb(c, 0, hip, .092, L.kx, hip + L.ky, .066); limb(c, L.kx, hip + L.ky, .066, L.ax, hip + L.ay - .02, .05);
      c.save(); c.translate(L.ax, hip + L.ay); c.rotate(-L.f); c.fillStyle = sc; c.beginPath(); c.moveTo(-.075, -.045); c.quadraticCurveTo(-.09, .05, -.07, .06); c.lineTo(.17, .06); c.quadraticCurveTo(.185, .01, .11, -.005); c.quadraticCurveTo(.06, -.02, .045, -.06); c.closePath(); c.fill(); c.fillStyle = shade || (sc === shoe ? '#fff' : '#b5ab9d'); c.fillRect(-.075, .055, .25, .022); c.restore();
    }
    function arm(ang, el, col, hand, phone) {
      var ex = shX + Math.sin(ang) * .29, ey = shY + .03 + Math.cos(ang) * .29, b = ang + el, wx = ex + Math.sin(b) * .25, wy = ey + Math.cos(b) * .25;
      c.fillStyle = hand; c.beginPath(); c.ellipse(wx + Math.sin(b) * .055, wy + Math.cos(b) * .055, .062, .038, Math.PI / 2 - b, 0, 7); c.fill();
      c.fillStyle = col; limb(c, shX, shY + .03, .078, ex, ey, .06); limb(c, ex, ey, .06, wx, wy, .046);
      if (phone) { var px = wx + Math.sin(b) * .09, py = wy + Math.cos(b) * .09 - .03; c.save(); c.translate(px, py); c.rotate(lerp(.9, .2, lift)); c.fillStyle = '#0a0908'; rr(c, -.012, -.085, .024, .17, .008); c.fill(); if (!shade) { c.fillStyle = 'rgba(255,238,200,' + lift + ')'; c.fillRect(-.016, -.078, .006, .156); } c.restore(); c.fillStyle = hand; c.beginPath(); c.ellipse(px - .005, py + .055, .036, .026, 0, 0, 7); c.fill(); }
      return [wx, wy];
    }
    arm(.38 * -sw * -1 * .9, .3 + .22 * Math.max(0, sw), coatD, skinD);
    drawLeg(B, pantsB, shoeB); drawLeg(A, pants, shoe);
    /* צוואר וראש */
    c.save(); c.translate(shX + .012, shY - .05); c.fillStyle = skinD; limb(c, 0, .03, .056, .018, -.09, .05); c.translate(.02, -.1); c.rotate(lerp(.03, -.42, up) + sw * .015); 
    c.fillStyle = skin; c.beginPath(); c.moveTo(-.075, -.02); c.bezierCurveTo(-.115, -.1, -.09, -.2, .0, -.205); c.bezierCurveTo(.055, -.205, .088, -.17, .088, -.135); c.lineTo(.086, -.118); c.lineTo(.112, -.078); c.quadraticCurveTo(.114, -.066, .094, -.064); c.lineTo(.098, -.05); c.lineTo(.09, -.042); c.lineTo(.094, -.03); c.quadraticCurveTo(.094, .012, .058, .014); c.quadraticCurveTo(.02, .012, -.01, -.012); c.closePath(); c.fill();
    if (!shade) { c.fillStyle = 'rgba(60,32,18,.35)'; c.beginPath(); c.moveTo(-.012, -.05); c.quadraticCurveTo(.02, -.012, .09, -.03); c.quadraticCurveTo(.094, .012, .058, .014); c.quadraticCurveTo(.02, .012, -.02, -.014); c.fill(); c.fillStyle = '#2a1a10'; c.beginPath(); c.ellipse(.067, -.112, .008, .0065, 0, 0, 7); c.fill(); c.lineWidth = .01; c.strokeStyle = '#2a1a10'; c.beginPath(); c.moveTo(.052, -.134); c.lineTo(.084, -.138); c.stroke(); }
    c.fillStyle = shade || '#21160e'; c.beginPath(); c.moveTo(.08, -.158); c.bezierCurveTo(.1, -.235, .01, -.25, -.045, -.232); c.bezierCurveTo(-.125, -.21, -.128, -.1, -.082, -.03); c.lineTo(-.045, -.045); c.lineTo(-.038, -.09); c.lineTo(-.012, -.1); c.lineTo(-.006, -.15); c.quadraticCurveTo(.04, -.17, .08, -.158); c.fill();
    c.fillStyle = skin; c.beginPath(); c.ellipse(-.024, -.082, .017, .027, .15, 0, 7); c.fill();
    if (!shade && lift > .5) { c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, .13, -.06, .15, [0, 'rgba(255,230,180,' + .28 * lift + ')', 1, 'rgba(255,230,180,0)']); c.beginPath(); c.arc(.03, -.09, .1, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; }
    c.restore();
    /* מעיל קצר */
    var hem = sw * .03; c.fillStyle = shade || lin(c, -.16, 0, .17, 0, [0, '#a57b4c', .28, coat, 1, '#463322']); c.beginPath(); c.moveTo(shX - .055, shY - .075); c.bezierCurveTo(shX - .15, shY - .04, shX - .165, shY + .1, -.135, hip - .2); c.quadraticCurveTo(-.15, hip, -.145 - hem, hip + .13); c.quadraticCurveTo(0, hip + .17, .14 + hem, hip + .125); c.quadraticCurveTo(.145, hip - .1, shX + .13, shY + .2); c.bezierCurveTo(shX + .15, shY + .05, shX + .1, shY - .045, shX + .06, shY - .075); c.closePath(); c.fill();
    if (!shade) { c.strokeStyle = 'rgba(20,12,6,.45)'; c.lineWidth = .009; c.beginPath(); c.moveTo(shX + .07, shY - .02); c.quadraticCurveTo(shX + .1, shY + .2, .105, hip + .12); c.stroke(); c.beginPath(); c.moveTo(-.1, hip + .02); c.lineTo(-.02, hip + .035); c.stroke(); c.fillStyle = '#d8cbb3'; c.beginPath(); c.moveTo(shX - .06, shY - .085); c.quadraticCurveTo(shX + .02, shY - .03, shX + .075, shY - .085); c.lineTo(shX + .08, shY - .045); c.quadraticCurveTo(shX + .01, shY + .02, shX - .075, shY - .05); c.fill(); }
    /* תיק גב */
    c.fillStyle = shade || lin(c, -.32, 0, -.12, 0, [0, '#5b4a35', .3, '#2c241b', 1, '#1b1611']); c.save(); c.translate(shX - .19, shY + .2); c.rotate(.06 + sw * .012); rr(c, -.085, -.19, .17, .4, .065); c.fill(); c.fillStyle = shade || '#c9a35a'; c.fillRect(-.06, .04, .05, .008); c.restore();
    if (!shade) { c.strokeStyle = '#1b1611'; c.lineWidth = .028; c.beginPath(); c.moveTo(shX - .1, shY - .03); c.quadraticCurveTo(shX + .1, shY + .02, shX + .02, shY + .22); c.quadraticCurveTo(shX - .02, shY + .32, shX - .12, shY + .34); c.stroke(); }
    var a1 = lerp(-.42 * sw, 1.02, lift), e1 = lerp(.28 + .24 * Math.max(0, -sw), 1.42, lift), H = arm(a1, e1, shade || lin(c, -.2, shY, .3, shY + .3, [0, '#96703f', .5, '#6d5236', 1, '#584128']), skin, lift > .02);
    c.restore();
    return { x: w.x - H[0] - .1, y: .42 + H[1] - .06, lift: lift };
  }

  /* ---------- העולם ---------- */
  var W = 0, H = 0, blurC = layer(64, 64), farC, FARH = 9;
  function makeFar() { farC = layer(1400, 520); var c = farC.getContext('2d'), r = rng(31), x = 0; while (x < 1400) { var w = 50 + r() * 90, h = 150 + r() * 330; c.fillStyle = lin(c, 0, 520 - h, 0, 520, [0, '#2a2119', 1, '#50391f']); c.fillRect(x, 520 - h, w, h); for (var yy = 520 - h + 14; yy < 500; yy += 15) for (var xx = x + 8; xx < x + w - 8; xx += 12) if (r() < .3) { c.fillStyle = 'rgba(255,205,128,' + (.25 + r() * .5) + ')'; c.fillRect(xx, yy, 5, 7); } x += w + r() * 16; } }
  function world(c, w, h, cam, t, o) {
    var s = h / cam.h, lit = ss(5.2, 6.2, t); o = o || {};
    c.save(); c.fillStyle = '#120f0b'; c.fillRect(0, 0, w, h);
    c.translate(w / 2 - cam.x * s, h / 2 - cam.y * s); c.scale(s, s);
    c.drawImage(build, BX, -BH, BW, BH);
    /* קרקע */
    var L = cam.x - w / s / 2 - 1, R = cam.x + w / s / 2 + 1, G = R - L;
    c.fillStyle = lin(c, 0, 0, 0, 1.15, [0, '#4a3c2b', .35, '#3a3025', 1, '#2a231b']); c.fillRect(L, 0, G, 1.15);
    c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = .014; c.beginPath(); for (var x = Math.floor(L); x < R; x += .8) { c.moveTo(cam.x + (x - cam.x) * 1, 0); c.lineTo(cam.x + (x - cam.x) * 1.14, 1.15); } c.moveTo(L, .38); c.lineTo(R, .38); c.stroke();
    /* השתקפות החלונות */
    c.save(); c.globalAlpha = .2; c.beginPath(); c.rect(L, 0, G, 1.15); c.clip(); c.transform(1, 0, 0, -.42, 0, 0); c.drawImage(build, 0, (BH - 2.8) * PM, BW * PM, 2.8 * PM, BX, -2.8, BW, 2.8); c.restore();
    c.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 9; i++) { x = BX + 1.85 + i * 3.5; if (x < L - 3 || x > R + 3) continue; c.save(); c.translate(x, .1); c.scale(1, .34); c.fillStyle = rad(c, 0, 0, 2.6, [0, 'rgba(255,186,96,.3)', 1, 'rgba(255,186,96,0)']); c.fillRect(-2.7, -.3, 5.4, 3.4); c.restore(); }
    c.globalCompositeOperation = 'source-over';
    /* שפת מדרכה וכביש */
    c.fillStyle = '#8b7759'; c.fillRect(L, 1.12, G, .05); c.fillStyle = '#443826'; c.fillRect(L, 1.17, G, .15); c.fillStyle = lin(c, 0, 1.3, 0, 2.6, [0, '#17130f', 1, '#0c0a08']); c.fillRect(L, 1.32, G, 4);
    /* ערב: העומק נבלע והאור נשאר סביב האדם */
    if (!o.noMan) { var mx = walkAt(t).c - .4, far0 = Math.max(6, G); c.fillStyle = rad(c, mx, -1, far0 * .62, [0, 'rgba(18,13,8,.05)', .35, 'rgba(18,13,8,.22)', 1, 'rgba(14,10,7,.8)']); c.fillRect(L, -BH, G, BH + 6); }
    sign(c, lit);
    if (lit > 0) { c.globalCompositeOperation = 'lighter'; var pu = .75 + .25 * Math.sin(t * 2.6); c.fillStyle = rad(c, SG.x + SG.w / 2, SG.y + .55, 3.1, [0, 'rgba(255,196,104,' + .14 * lit * pu + ')', .5, 'rgba(255,180,90,' + .06 * lit + ')', 1, 'rgba(255,180,90,0)']); c.fillRect(SG.x - 2, SG.y - 3, 7, 7); c.globalCompositeOperation = 'source-over'; }
    /* האדם, עם אור חם מהחנויות */
    if (!o.noMan) {
      var hp = man(c, t);
      if (hp.lift > .6 && !o.noBeam) { var ba = (hp.lift - .6) / .4 * (1 - ss(9.3, 9.8, t)); c.globalCompositeOperation = 'lighter'; c.fillStyle = lin(c, hp.x, hp.y, QX + QS, QY + QS / 2, [0, 'rgba(255,214,140,' +   .2 * ba + ')', 1, 'rgba(255,214,140,' + .04 * ba + ')']); c.beginPath(); c.moveTo(hp.x, hp.y); c.lineTo(QX, QY + QS); c.lineTo(QX, QY); c.lineTo(QX + QS, QY); c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(232,213,168,' + ba + ')'; c.lineWidth = .025; rr(c, QX - .05, QY - .05, QS + .1, QS + .1, .05); c.stroke(); }
    }
    /* פנס רחוב */
    [3.4, -8.2, 12.4].forEach(function (lx) { if (lx < L - 4 || lx > R + 4) return; c.fillStyle = '#0d0b08'; c.fillRect(lx - .045, -4.3, .09, 5.35); c.fillRect(lx - .1, .75, .2, .32); c.fillRect(lx - .95, -4.32, 1, .06); c.fillStyle = '#ffe9bd'; c.fillRect(lx - .95, -4.26, .5, .035); c.globalCompositeOperation = 'lighter'; c.fillStyle = lin(c, 0, -4.25, 0, .9, [0, 'rgba(255,208,130,.3)', 1, 'rgba(255,208,130,.02)']); c.beginPath(); c.moveTo(lx - .95, -4.22); c.lineTo(lx - .45, -4.22); c.lineTo(lx + .9, .9); c.lineTo(lx - 2.3, .9); c.fill(); c.fillStyle = rad(c, lx - .7, -4.22, .9, [0, 'rgba(255,225,165,.55)', 1, 'rgba(255,225,165,0)']); c.fillRect(lx - 1.7, -5.2, 2, 2); c.globalCompositeOperation = 'source-over'; });
    c.restore();
    /* חזית קרובה: עצים שנעים מהר יותר מהמצלמה */
    if (!o.noFore) { [[9.2, 5.6, 1.35], [-10.6, 6.2, 1.35]].forEach(function (q, k) { var S = s * q[2], X = w / 2 + (q[0] - cam.x) * S, Y = h / 2 + (1.75 - cam.y) * s, hh = q[1] * S, ww = hh * .8; if (X < -ww || X > w + ww) return; c.save(); c.translate(X, Y); c.transform(1, 0, Math.sin(t * .8 + k) * .008, 1, 0, 0); c.drawImage(tree, -ww / 2, -hh, ww, hh); c.restore(); }); }
  }

  /* ---------- דף הנכס בתוך הטלפון: 390 על 844 ---------- */
  var gal = [], poster = null;
  function loadImg(src, w, h, cb) { var im = new Image(); im.onload = function () { var l = layer(w, h); cover(l.getContext('2d'), im, im.naturalWidth, im.naturalHeight, 0, 0, w, h); cb(l); dirty = true; }; im.src = src; }
  var LEAD = (function () { var s = String(P.description || '').split(/\n/)[0].split(/\.\s/)[0].replace(/\.$/, '') + '.', o = ['']; s.split(' ').forEach(function (w) { if ((o[o.length - 1] + ' ' + w).length > 27) o.push(w); else o[o.length - 1] = (o[o.length - 1] + ' ' + w).trim(); }); return o.slice(0, 2); })();
  function page(c, t) {
    /* אותו מבנה כמו property.html בטלפון: סרטון לרוחב, כותרת ומחיר, תיאור, תמונות, מפה */
    var sc = ss(14.9, 15.8, t) * 742 + ss(16.5, 17.3, t) * 400, gx = ss(15.8, 16.5, t) * 190, home = P.id === 'herzliya-gold';
    c.fillStyle = INK; c.fillRect(0, 0, 390, 844); c.save(); c.translate(0, -sc);
    if (sc < 700) {
      c.font = '700 22px "Playfair Display",Georgia,serif'; c.direction = 'ltr'; wordmark(c, 370 - c.measureText('VIEWESTATE').width, 86, 22);
      rr(c, 20, 58, 100, 42, 14); c.strokeStyle = GOLD; c.lineWidth = 1.3; c.stroke(); text(c, 'כל הנכסים ←', 70, 84, 14, PALE, 500, 'center');
      c.save(); c.beginPath(); c.rect(0, 112, 390, 220); c.clip();
      if (vid && vid.readyState >= 2 && vid.videoWidth && !vid.paused) cover(c, vid, vid.videoWidth, vid.videoHeight, 0, 112, 390, 220); else if (poster) cover(c, poster, poster.width, poster.height, 0, 112, 390, 220, 1.03 + (t - 12) * .012);
      c.fillStyle = lin(c, 0, 230, 0, 332, [0, 'rgba(20,17,13,0)', 1, 'rgba(20,17,13,.55)']); c.fillRect(0, 230, 390, 102); c.restore();
      [[20, 42, 21], [70, 50, 14], [128, 143, 14]].forEach(function (q) { rr(c, q[0], 278, q[1], 42, q[2]); c.fillStyle = 'rgba(26,24,20,.7)'; c.fill(); c.strokeStyle = 'rgba(201,163,90,.75)'; c.lineWidth = 1.2; c.stroke(); });
      c.fillStyle = '#F8F4EE'; c.beginPath(); c.moveTo(33, 295); c.lineTo(37, 295); c.lineTo(43, 290); c.lineTo(43, 308); c.lineTo(37, 303); c.lineTo(33, 303); c.fill(); c.strokeStyle = '#F8F4EE'; c.lineWidth = 1.6; c.beginPath(); c.arc(44, 299, 5, -.9, .9); c.stroke();
      text(c, '4K', 95, 304, 14, '#F8F4EE', 600, 'center'); text(c, 'צפייה במסך מלא', 200, 304, 14, '#F8F4EE', 500, 'center');
      var a = out(12.5, 13.5, t), yy = (1 - a) * 22; c.globalAlpha = a;
      rr(c, 291, 354 + yy, 79, 28, 10); c.fillStyle = 'rgba(79,140,104,.26)'; c.fill(); c.strokeStyle = 'rgba(127,190,153,.6)'; c.lineWidth = 1; c.stroke(); text(c, 'למכירה', 330, 373 + yy, 14, '#A9DDBF', 500, 'center');
      text(c, nameA[0], 370, 438 + yy, 50, '#F8F4EE', 700); if (nameA[1]) text(c, nameA[1], 370, 478 + yy, 26, 'rgba(248,244,238,.92)', 400);
      text(c, [P.neighborhood, P.city].filter(Boolean).join(', '), 370, 507 + yy, 16, 'rgba(248,244,238,.84)', 400); text(c, price, 370, 560 + yy, 40, GOLD, 700); c.globalAlpha = 1;
    }
    var st = [[P.rooms, 'חדרים'], [P.area, 'מ"ר'], [P.floor, 'קומה'], [P.balcony, 'מ"ר מרפסת'], [P.parking, 'חניות']].filter(function (q) { return q[0]; });
    st.forEach(function (q, i) { var X = 370 - 350 / st.length * (i + .5); text(c, String(q[0]), X, 624, 35, PALE, 500, 'center'); text(c, q[1], X, 650, 13, 'rgba(248,244,238,.78)', 400, 'center'); });
    text(c, 'תיאור הנכס', 370, 706, 15, GOLD, 600); LEAD.forEach(function (s, i) { text(c, s, 370, 744 + i * 35, 26, '#F8F4EE', 500); });
    gal.forEach(function (g, i) { if (!g) return; var X = 370 - 304 - i * 312 + gx; if (X > 390 || X < -310) return; c.save(); rr(c, X, 830, 304, 340, 18); c.clip(); cover(c, g, g.width, g.height, X, 830, 304, 340); c.restore(); });
    text(c, 'הסביבה', 370, 1226, 15, GOLD, 600); text(c, home ? 'מרכז קניות מתחת לבית' : 'מה יש ליד הבית', 370, 1264, 28, '#F8F4EE', 500); if (home) text(c, '3 פארקים ו-4 בתי ספר', 370, 1300, 28, GOLD, 500);
    /* המפה: לחיצה על סימן פותחת מעליו את שם המקום */
    c.save(); c.beginPath(); c.rect(0, 1324, 390, 470); c.clip(); c.fillStyle = '#1d1913'; c.fillRect(0, 1324, 390, 470); c.translate(212, 1530); c.rotate(-.5);
    var r = rng(4), i, j; c.fillStyle = '#33472f'; rr(c, 14, -96, 104, 150, 8); c.fill(); rr(c, -154, 14, 82, 84, 8); c.fill(); rr(c, -84, -150, 82, 40, 8); c.fill();
    c.fillStyle = '#3a3226'; for (i = -6; i < 6; i++) for (j = -6; j < 6; j++) if (r() < .5) c.fillRect(i * 56 + 9, j * 56 + 9, 18 + r() * 18, 18 + r() * 18);
    c.strokeStyle = '#4a3f2d'; c.lineWidth = 7; c.beginPath(); for (i = -6; i < 7; i++) { c.moveTo(i * 56, -400); c.lineTo(i * 56, 400); c.moveTo(-400, i * 56); c.lineTo(400, i * 56); } c.stroke(); c.strokeStyle = '#6f5c38'; c.lineWidth = 13; c.beginPath(); c.moveTo(-400, 112); c.lineTo(400, 112); c.stroke(); c.rotate(.5);
    c.setLineDash([2, 6]); c.strokeStyle = 'rgba(232,213,168,.45)'; c.lineWidth = 1.2; [92, 176].forEach(function (R) { c.beginPath(); c.arc(0, 0, R, 0, 7); c.stroke(); }); c.setLineDash([]);
    c.fillStyle = rad(c, 0, 0, 120, [0, 'rgba(255,210,130,.7)', .4, 'rgba(240,190,98,.25)', 1, 'rgba(240,190,98,0)']); c.fillRect(-120, -120, 240, 240);
    c.fillStyle = '#7a5d2a'; c.fillRect(-9, -16, 18, 24); c.fillStyle = '#EBD49A'; c.fillRect(-9, -24, 18, 12);
    var pk = ss(17.95, 18.35, t), lx = -84, ly = 62; if (pk > 0) { c.strokeStyle = '#F0DDB0'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -4); c.quadraticCurveTo(lerp(0, lx / 2 - 18, pk), lerp(-4, ly / 2 - 16, pk), lx * pk, lerp(-4, ly, pk)); c.stroke(); }
    [[24, 20, '#D3B4E8'], [66, 72, '#8FC79A'], [lx, ly, '#8FC79A', 1], [-150, -28, '#E3BE6E'], [128, -44, '#E3BE6E'], [-54, 158, '#E3BE6E'], [92, 176, '#E3BE6E'], [-56, -72, '#8FC79A']].forEach(function (q, k) { var z = out(17 + k * .07, 17.5 + k * .07, t), on = q[3] && pk > .3; c.beginPath(); c.arc(q[0], q[1], (on ? 19 : 16) * z, 0, 7); c.fillStyle = on ? q[2] : INK; c.fill(); c.strokeStyle = q[2]; c.lineWidth = 1.6; c.stroke(); c.beginPath(); c.arc(q[0], q[1], 4.5 * z, 0, 7); c.fillStyle = on ? INK : q[2]; c.fill(); });
    if (nameA[1]) { rr(c, -52, -66, 104, 30, 4); c.fillStyle = GOLD; c.fill(); text(c, nameA[1], 0, -46, 14, INK, 700, 'center'); }
    if (pk > 0 && home) { c.globalAlpha = pk; rr(c, lx - 66, ly - 84 + (1 - pk) * 8, 132, 56, 10); c.fillStyle = INK; c.fill(); c.strokeStyle = '#8FC79A'; c.lineWidth = 1.3; c.stroke(); text(c, 'פארק תדהר', lx, ly - 61 + (1 - pk) * 8, 16, '#F8F4EE', 600, 'center'); text(c, "200 מ׳", lx, ly - 40 + (1 - pk) * 8, 14, '#8FC79A', 500, 'center'); c.globalAlpha = 1; }
    tap(c, lx, ly, t, 17.95); c.restore();
    text(c, 'פרטי הנכס', 370, 1842, 24, '#F8F4EE', 600); c.fillStyle = GOLD; c.fillRect(314, 1856, 56, 1.5);
    [['מחיר', price], ['עיר', P.city], ['שטח', P.area ? P.area + ' מ"ר' : ''], ['קומה', String(P.floor || '')]].forEach(function (q, i) { var X = i % 2 ? 184 : 370, Y = 1890 + (i >> 1) * 38; text(c, q[0], X, Y, 14, 'rgba(248,244,238,.7)', 400); text(c, q[1] || '', X - 164, Y, 15, '#F8F4EE', 600, 'left'); c.fillStyle = 'rgba(201,163,90,.28)'; c.fillRect(X - 164, Y + 12, 164, 1); });
    c.restore();
    /* כפתור והודעה */
    var pr = Math.max(0, 1 - Math.abs(t - 19.05) * 5), b = out(13.2, 14, t), sh = ss(19.15, 19.75, t), done = ss(21.6, 22, t);
    c.save(); c.translate(299, 790 + (1 - b) * 90); c.scale(1 - pr * .07, 1 - pr * .07); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 24; rr(c, -76, -27, 152, 54, 27); c.fillStyle = pr > .3 ? PALE : GOLD; c.fill(); c.shadowBlur = 0; text(c, 'השאירו הודעה', 0, 6, 17, INK, 700, 'center'); c.restore();
    if (sh > 0) {
      c.fillStyle = 'rgba(10,8,6,' + .55 * sh + ')'; c.fillRect(0, 0, 390, 844); c.save(); c.translate(0, (1 - sh) * 480); rr(c, 12, 400, 366, 432, 24); c.fillStyle = '#221f1a'; c.fill(); c.strokeStyle = 'rgba(201,163,90,.55)'; c.lineWidth = 1.2; c.stroke();
      c.save(); c.globalAlpha = 1 - done; text(c, 'מתעניינים?', 350, 456, 29, '#F8F4EE', 700); text(c, 'השאירו הודעה', 350, 490, 29, '#F8F4EE', 700);
      var s1 = 'יונתן', s2 = 'אפשר לבוא לראות?', n1 = Math.floor(clamp((t - 19.8) * 7, 0, s1.length)), n2 = Math.floor(clamp((t - 20.3) * 19, 0, s2.length));
      [['שם', s1.slice(0, n1), 524], ['הודעה', s2.slice(0, n2), 624]].forEach(function (q) { text(c, q[0], 350, q[2], 15, 'rgba(248,244,238,.75)', 400); rr(c, 40, q[2] + 12, 310, 54, 12); c.fillStyle = INK; c.fill(); c.strokeStyle = 'rgba(201,163,90,.4)'; c.stroke(); text(c, q[1], 334, q[2] + 46, 19, '#F8F4EE', 500); });
      var p2 = Math.max(0, 1 - Math.abs(t - 21.45) * 6); rr(c, 40, 740, 310, 58, 12); c.fillStyle = p2 > .3 ? PALE : GOLD; c.fill(); text(c, 'שלח', 195, 776, 20, INK, 700, 'center'); c.restore();
      if (done > 0) { c.globalAlpha = done; c.strokeStyle = PALE; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.arc(195, 560, 44, -Math.PI / 2, -Math.PI / 2 + 6.283 * out(21.6, 22.3, t)); c.stroke(); c.beginPath(); c.moveTo(174, 562); c.lineTo(190, 577); c.lineTo(217, 545); c.stroke(); text(c, 'ההודעה בדרך לדורון', 195, 664, 27, '#F8F4EE', 700, 'center'); c.globalAlpha = 1; }
      c.restore();
    }
  }
  function tap(c, x, y, t, t0) { var k = (t - t0) / .6; if (k < -.7 || k > 1) return; c.fillStyle = 'rgba(255,248,230,' + (k < 0 ? .45 * (1 + k / .7) : .45 * (1 - k)) + ')'; c.beginPath(); c.arc(x, y, k < 0 ? 20 - k * 8 : 20, 0, 7); c.fill(); if (k > 0) { c.strokeStyle = 'rgba(255,240,205,' + (1 - k) + ')'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 20 + 34 * k, 0, 7); c.stroke(); } }
  function screen(c, t) {
    var lock = ss(9.9, 10.25, t), op = ss(12, 12.65, t);
    if (op < 1) {
      /* המצלמה של הטלפון רואה את אותו רחוב */
      var k = ss(8.1, 9.7, t), cam = { x: lerp(-1.7, QX + QS / 2, k), y: lerp(-3.1, QY + QS / 2 + .1, k), h: lerp(8, 2.57, k) };
      world(c, 390, 844, cam, t, { noMan: 1, noFore: 1 });
      c.fillStyle = lin(c, 0, 0, 0, 844, [0, 'rgba(0,0,0,.6)', .2, 'rgba(0,0,0,0)', .75, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,.78)']); c.fillRect(0, 0, 390, 844);
      var s = 844 / cam.h, qx = 195 + (QX + QS / 2 - cam.x) * s, qy = 422 + (QY + QS / 2 - cam.y) * s, half = lerp(150, QS * s / 2 + 13, lock), mx = lerp(195, qx, lock), my = lerp(400, qy, lock);
      c.strokeStyle = lock > .5 ? '#FFD98A' : '#fff'; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (d) { var X = mx + d[0] * half, Y = my + d[1] * half; c.moveTo(X, Y - d[1] * 34); c.lineTo(X, Y); c.lineTo(X - d[0] * 34, Y); }); c.stroke();
      if (t > 10.2 && t < 11.1) { var y = my - half + 2 * half * ss(10.2, 11, t); c.fillStyle = lin(c, 0, y - 60, 0, y, [0, 'rgba(255,214,130,0)', 1, 'rgba(255,214,130,.45)']); c.fillRect(mx - half, Math.max(y - 60, my - half), half * 2, Math.min(60, y - my + half)); c.fillStyle = '#FFE3A6'; c.fillRect(mx - half, y - 2, half * 2, 4); }
      c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.arc(195, 762, 33, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(195, 762, 26, 0, 7); c.fill();
      var bn = out(10.95, 11.5, t); if (bn > 0) { c.save(); c.translate(0, (1 - bn) * -150); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 30; rr(c, 16, 60, 358, 92, 24); c.fillStyle = '#FBF7F0'; c.fill(); c.shadowBlur = 0; c.save(); rr(c, 298, 74, 62, 62, 14); c.clip(); if (gal[0]) c.drawImage(gal[0], 270, 74, 87, 62); c.restore(); text(c, nameA.join(', '), 284, 101, 19, INK, 700); c.font = '500 15px ' + SERIF; c.direction = 'ltr'; c.textAlign = 'right'; c.fillStyle = '#7b5a1d'; c.fillText('viewestate.co.il', 284, 128); c.restore(); }
      tap(c, 170, 112, t, 11.85);
    }
    if (op > 0) { c.save(); if (op < 1) { var x0 = lerp(16, 0, op), y0 = lerp(60, 0, op); rr(c, x0, y0, lerp(358, 390, op), lerp(92, 844, op), lerp(24, 40, op)); c.clip(); c.globalAlpha = clamp(op * 3, 0, 1); } page(c, t); c.restore(); }
    tap(c, 299, 790, t, 19.05); tap(c, 195, 770, t, 21.45);
    if (t > 14.9) { c.fillStyle = lin(c, 0, 0, 0, 74, [0, 'rgba(26,24,20,.96)', .6, 'rgba(26,24,20,.8)', 1, 'rgba(26,24,20,0)']); c.globalAlpha = ss(14.9, 15.3, t); c.fillRect(0, 0, 390, 74); c.globalAlpha = 1; }
    /* שורת מצב */
    c.fillStyle = 'rgba(255,255,255,.95)'; c.font = '600 16px ' + SERIF; c.direction = 'ltr'; c.textAlign = 'left'; c.fillText('19:42', 34, 33); rr(c, 334, 20, 25, 12, 4); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.3; c.stroke(); c.fillRect(337, 23, 15, 6);
  }
  var phoneC = layer(780, 1688);
  function phone(c, w, h, t) {
    var k = out(8, 9.1, t) * (1 - ss(23.2, 24, t) * 0); if (k <= 0) return;
    var ph = Math.min(h * .93, w * .86 * 844 / 390), z = ph / 872;
    var X = w / 2, Y = h / 2 + (1 - k) * h * 1.05;
    var pc = phoneC.getContext('2d'); pc.setTransform(2, 0, 0, 2, 0, 0); pc.globalAlpha = 1; pc.globalCompositeOperation = 'source-over'; pc.save(); screen(pc, t); pc.restore();
    c.save(); c.translate(X, Y); c.rotate((1 - k) * .16); c.scale(z, z);
    c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 70 * z * dpr; c.shadowOffsetY = 26 * z * dpr; rr(c, -209, -436, 418, 872, 66); c.fillStyle = '#0b0a08'; c.fill(); c.restore();
    c.fillStyle = '#5c4a30'; c.fillRect(-212, -200, 4, 62); c.fillRect(-212, -124, 4, 62); c.fillRect(208, -170, 4, 96);
    rr(c, -209, -436, 418, 872, 66); c.lineWidth = 3; c.strokeStyle = lin(c, -209, -436, 209, 436, [0, '#f0dcae', .25, '#7a5f34', .6, '#a98748', 1, '#4a3a20']); c.stroke();
    c.save(); rr(c, -195, -422, 390, 844, 53); c.clip(); c.drawImage(phoneC, -195, -422, 390, 844); c.fillStyle = lin(c, -195, -422, 195, 100, [0, 'rgba(255,255,255,.09)', .32, 'rgba(255,255,255,.02)', .33, 'rgba(255,255,255,0)']); c.fillRect(-195, -422, 390, 844); c.restore();
    c.fillStyle = '#050403'; rr(c, -54, -408, 108, 30, 15); c.fill(); c.restore();
  }

  /* ---------- מצלמה ---------- */
  function camera(t, asp) {
    var m = walkAt(t).c, tall = asp < 1.1, h0 = tall ? 4.9 : 3.9, h1 = tall ? 8.2 : 6.7, k = ss(5, 7.1, t), p = ss(7.7, 9.3, t);
    var x = lerp(m - (tall ? .35 : 1.5), tall ? -1.75 : -1.6, k), y = lerp(tall ? -1.1 : -.85, tall ? -2.3 : -2.02, k), h = lerp(h0 - .35 * Math.sin(clamp(t / 5, 0, 1) * 1.57), h1, k);
    return { x: lerp(x, QX + QS / 2, p), y: lerp(y, -3.5, p), h: lerp(h, h1 * .72, p) };
  }
  function frame(t) {
    var w = W, h = H, c = cx, bl = ss(7.9, 8.9, t);
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalAlpha = 1;
    if (bl < 1) world(c, w, h, camera(t, w / h), t);
    if (bl > 0) { /* טשטוש רקע: ציור קטן שנמתח */ var bt = Math.min(t, 9.4), bw = Math.round(lerp(300, 44, bl)), bh = Math.round(bw * h / w); if (blurC.width !== bw || blurC.height !== bh) { blurC.width = bw; blurC.height = bh; } var b = blurC.getContext('2d'); b.setTransform(1, 0, 0, 1, 0, 0); world(b, bw, bh, camera(bt, w / h), t, { noBeam: 1, noFore: 1 }); c.globalAlpha = clamp(bl * 2.2, 0, 1); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(blurC, -w * .02, -h * .02, w * 1.04, h * 1.04); c.globalAlpha = 1; c.fillStyle = 'rgba(16,13,10,' + (.35 * bl + .22 * ss(12, 13.4, t)) + ')'; c.fillRect(0, 0, w, h); }
    if (t > 12) { c.globalCompositeOperation = 'lighter'; c.fillStyle = rad(c, w / 2, h / 2, h * .8, [0, 'rgba(201,150,70,' + .2 * ss(12, 13.2, t) + ')', 1, 'rgba(201,150,70,0)']); c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
    /* גרעיניות רק על הרחוב, לא על מסך הטלפון */
    if (noise) { c.fillStyle = c.createPattern(noise, 'repeat'); c.save(); c.fillRect(0, 0, w, h); c.restore(); }
    phone(c, w, h, t);
    /* גימור */
    c.fillStyle = lin(c, 0, 0, 0, h, [0, 'rgba(26,24,20,.55)', .14, 'rgba(26,24,20,0)', .86, 'rgba(26,24,20,0)', 1, 'rgba(26,24,20,.7)']); if (bl < 1) { c.globalAlpha = 1 - bl; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    var f = Math.max(1 - ss(T0, T0 + .5, t), ss(23.3, 23.95, t)); if (f > 0) { c.fillStyle = 'rgba(26,24,20,' + f + ')'; c.fillRect(0, 0, w, h); }
  }

  /* ---------- הפעלה ---------- */
  var dpr = 1, t = T0, last = 0, playing = false, seen = false, paused = still, ready = false, dirty = true, cur = -1;
  function size() { var r = cv.getBoundingClientRect(); if (!r.width || (ready && Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1 && cv.width > 300)) return; dpr = Math.min(window.devicePixelRatio || 1, 2, 2200 / r.width); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); dirty = true; }
  function mark() {
    var i = 0; while (i < 3 && t >= STEP[i + 1]) i++;
    steps.forEach(function (e, k) { e.style.setProperty('--p', k < i ? 1 : k > i ? 0 : clamp((t - STEP[i]) / ((STEP[i + 1] || T) - STEP[i]), 0, 1)); if (cur !== i) { e.classList.toggle('on', k === i); if (k === i) e.setAttribute('aria-current', 'step'); else e.removeAttribute('aria-current'); } }); cur = i;
  }
  function video() { if (!vid) return; var need = playing && t > 10.5 && t < 16; if (need && vid.paused) { vid.muted = true; var p = vid.play(); if (p) p.catch(function () {}); } else if (!need && !vid.paused) { vid.pause(); if (t < 10) try { vid.currentTime = 0; } catch (e) {} } }
  function loop(now) { if (!playing) return; var d = Math.min(.05, (now - last) / 1000 || 0); last = now; t += d; if (t >= T) t -= T - T0; video(); frame(t); mark(); requestAnimationFrame(loop); }
  function sync() { var go = ready && seen && !paused && !document.hidden; if (go && !playing) { playing = true; last = performance.now(); requestAnimationFrame(loop); } else if (!go) { playing = false; video(); if (ready) { frame(t); mark(); } } root.classList.toggle('is-paused', paused); btn.setAttribute('aria-label', paused ? 'הפעלת האנימציה' : 'עצירת האנימציה'); }
  function seek(s) { t = s; if (ready) { frame(t); mark(); } }
  function init() {
    if (ready) return; makeBuild(); makeTree(); makeNoise(); ready = true; size(); if (still) t = 7.6;
    (P.gallery || []).slice(0, 4).forEach(function (s, i) { loadImg(s, 600, 428, function (l) { gal[i] = l; if (!playing) frame(t); }); });
    loadImg(vid.getAttribute('poster') || P.poster, 1280, 720, function (l) { poster = l; if (!playing) frame(t); });
    sync();
  }
  btn.addEventListener('click', function () { paused = !paused; sync(); });
  steps.forEach(function (e, i) { e.addEventListener('click', function () { seek(still || paused ? [7.6, 11.6, 16.6, 22.6][i] : STEP[i] + (i ? 0 : .01)); }); });
  window.addEventListener('resize', function () { if (ready) { size(); if (!playing) frame(t); } });
  document.addEventListener('visibilitychange', sync);
  root._film = { replay: function () { if (still) return; seen = false; paused = false; t = T0; sync(); }, seek: function (s) { paused = true; sync(); seek(s); }, end: XEND };
  var fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('700 30px "Noto Serif Hebrew"', 'א'), document.fonts.load('700 20px "Playfair Display"', 'V')]).catch(function () {}) : Promise.resolve();
  var go = function () { Promise.race([fonts, new Promise(function (r) { setTimeout(r, 2500); })]).then(init); };
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) { io.disconnect(); if (vid && vid.preload === 'none') { vid.preload = 'auto'; vid.load(); } go(); } }, { rootMargin: '900px 0px' }); io.observe(root);
    /* מתחיל רק כשרוב התמונה על המסך, ונעצר רק כשכמעט יצאה ממנו */
    new IntersectionObserver(function (es) { var q = es[es.length - 1].intersectionRatio; if (q > .7) seen = true; else if (q < .15) seen = false; sync(); }, { threshold: [0, .15, .3, .5, .7, .75, .9, 1] }).observe(cv);
  } else { seen = true; go(); }
})();

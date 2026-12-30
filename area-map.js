/* ============================================================
   ViewEstate — מפת הסביבה בדף הנכס
   ------------------------------------------------------------
   מציירת מפה וקטורית בצבעי האתר מנתוני OpenStreetMap.
   כדי להוסיף מפה לנכס: להוסיף כאן רשומה לפי מזהה הנכס (id).
   places: מקומות בעלי שם. גני ילדים וגני שעשועים מסומנים
   אוטומטית מנתוני המפה.
   ============================================================ */
(function () {
  'use strict';
  var AREAS = {
    'herzliya-gold': {
      lat: 32.08531, lon: 34.97997, pin: 'ניסים אלוני 4', pin_en: '4 Nissim Aloni',
      /* metres from lat/lon to the middle of the building itself [east, south] */
      home: [-38, -30], floors: 17,
      places: [
        { type: 'school', lat: 32.08597, lon: 34.98179, name: 'בית חינוך פסגות ע"ש חיים גורי', name_en: 'Psagot School' },
        { type: 'school', lat: 32.08253, lon: 34.97756, name: 'בית ספר שיא ע"ש אורה הרצוג', name_en: 'Si School (Aura Herzog)' },
        { type: 'school', lat: 32.08086, lon: 34.98074, name: 'בית ספר רעות ע"ש רועי קליין', name_en: "Re'ut School (Roi Klein)" },
        { type: 'school', lat: 32.08553, lon: 34.97471, name: 'בית חינוך ע"ש שמעון פרס', name_en: 'Shimon Peres School' },
        { type: 'shop', at: [-38, -30], mark: [24, 12], near: 'מתחת לבניין', near_en: 'Downstairs', name: 'שפיר סנטר: מרכז קניות וסופר', name_en: 'Shapir Center: shops and supermarket' },
        { type: 'park', at: [-95, -72], mark: [-126, -76], name: 'פארק מרכז שפיר', name_en: 'Shapir Center Park' },
        { type: 'park', at: [66, 112], icon: 'ruin', name: 'החווה הפרסית: פארק ואתר ארכיאולוגי', name_en: 'The Persian Farm: park and archaeological site' },
        { type: 'park', lat: 32.08447, lon: 34.97785, name: 'פארק תדהר', name_en: 'Tidhar Park' }
      ]
    }
  };
  var T = {
    he: { label: 'הסביבה', shop: 'קניות', mall: 'מרכז קניות מתחת לבית', and: ' ו-', parks: function (n) { return n === 1 ? 'פארק אחד' : n + ' פארקים'; }, schools: function (n) { return n === 1 ? 'בית ספר אחד' : n + ' בתי ספר'; }, upto: function (d) { return 'עד ' + d + ' מ׳'; }, school: 'בתי ספר', kinder: 'גני ילדים', park: 'פארקים', play: 'גני שעשועים', m: 'מ׳', air: 'המרחקים בקו אווירי, בקירוב', kinder1: 'גן ילדים', play1: 'גן שעשועים', filter: 'הצגה על המפה', aria: 'מפת הסביבה של הנכס' },
    en: { label: 'The neighborhood', shop: 'Shopping', mall: 'Shopping right downstairs', and: ' and ', parks: function (n) { return n + (n === 1 ? ' park' : ' parks'); }, schools: function (n) { return n + (n === 1 ? ' school' : ' schools'); }, upto: function (d) { return 'within ' + d + ' m'; }, school: 'Schools', kinder: 'Kindergartens', park: 'Parks', play: 'Playgrounds', m: 'm', air: 'Approximate straight-line distances', kinder1: 'Kindergarten', play1: 'Playground', filter: 'Show on map', aria: 'Neighborhood map' }
  };
  var IC = {
    school: '<path d="M12 4 2.5 9 12 14l9.5-5z"/><path d="M6.5 11.2V16c0 1.3 2.5 2.5 5.5 2.5s5.5-1.2 5.5-2.5v-4.8"/><path d="M21.5 9v5.5"/>',
    park: '<path d="M12 21v-7"/><path d="M12 3c3 0 5 2 5 4.3 1.700.5 2.700 1.900 2.700 3.400 0 2-1.700 3.600-3.900 3.600H8.200c-2.200 0-3.900-1.600-3.900-3.600 0-1.500 1-2.900 2.700-3.400C7 5 9 3 12 3z"/>',
    kinder: '<rect x="3.500" y="13" width="7.500" height="7.500" rx="1"/><rect x="13" y="13" width="7.500" height="7.500" rx="1"/><rect x="8.200" y="3.500" width="7.500" height="7.500" rx="1"/>',
    play: '<path d="M5 20V5"/><path d="M5 5h4v3c0 6 4 9 10 10.500"/><path d="M9 20v-9"/><path d="M5 9.500h4M5 14h4"/>',
    shop: '<path d="M5 8h14l1 12.500H4z"/><path d="M8.500 10.500V7a3.500 3.500 0 0 1 7 0v3.500"/>',
    ruin: '<path d="M4 20.500h16M5.500 18h13M6 4h12l-1.500 3h-9z"/><path d="M8.500 7v11M12 7v11M15.500 7v11"/>',
    home: '<path d="m3.500 11 8.500-7 8.500 7"/><path d="M5.500 9.500V20h13V9.500"/><path d="M10 20v-5.500h4V20"/>'
  };
  function icon(k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var F = '"Noto Serif Hebrew",Georgia,serif';
  var CSS = [
    '.am{position:relative;padding:112px 0 0;--g:var(--dz-gut,20px)}',
    '.am__top{padding:0 var(--g);display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:28px 48px;margin-bottom:40px}',
    '.am__label{display:block;font:600 15px ' + F + ';color:#C9A35A;margin-bottom:18px}',
    '.am h2{font-family:' + F + ';font-weight:500;font-size:clamp(2rem,4.8vw,4.25rem);line-height:1.14;color:#F8F4EE;margin:0}.am h2 span{display:block}.am h2 span+span{color:#C9A35A}',
    '.am__chips{display:flex;flex-wrap:wrap;gap:4px 22px}',
    '.am__chip{display:inline-flex;align-items:center;gap:9px;min-height:44px;padding:0;border:0;border-bottom:1px solid transparent;background:none;color:rgba(248,244,238,.5);font:500 16px ' + F + ';cursor:pointer;transition:color .25s}',
    '.am__chip i{width:11px;height:11px;border-radius:50%;border:1.5px solid var(--c);transition:background .25s}',
    '.am__chip[aria-pressed=true]{color:#F8F4EE}.am__chip[aria-pressed=true] i{background:var(--c)}',
    '.am__map{position:relative;overflow:hidden;height:min(88vh,860px);min-height:620px;background:#16130f}',
    '.am__map>svg{display:block;width:100%;height:100%;position:absolute;inset:0}',
    '.am__map::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(to bottom,#1a1814 0,rgba(26,24,20,0) 90px,rgba(26,24,20,0) calc(100% - 70px),#1a1814 100%)}',
    '.am__pin{position:absolute;z-index:3;transform:translate(-50%,-50%);width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:#1a1814;border:1.5px solid var(--c);color:var(--c);padding:0;cursor:pointer;box-shadow:0 6px 20px rgba(0,0,0,.6);transition:opacity .3s,transform .3s,background .3s,color .3s}',
    '.am__pin svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}',
    '.am__pin.sm{width:11px;height:11px;border:0;background:var(--c);z-index:2;box-shadow:0 0 0 3px rgba(26,24,20,.75)}.am__pin.sm svg{display:none}.am__pin.sm::before{content:"";position:absolute;inset:-9px;border-radius:50%}',
    '.am__pin.on{background:var(--c);color:#1a1814;z-index:5;transform:translate(-50%,-50%) scale(1.16)}@media(hover:hover){.am__pin:not(.mute):hover{background:var(--c);color:#1a1814;z-index:5}.am__pin:not(.mute):hover .am__tip{opacity:1;visibility:visible}}',
    '.am__pin.off{opacity:0;pointer-events:none;visibility:hidden}',
    '.am__tip{position:absolute;bottom:calc(100% + 9px);left:50%;transform:translateX(-50%);white-space:nowrap;background:#1a1814;color:#F8F4EE;border:1px solid var(--c);border-radius:2px;padding:6px 12px;font:500 14px/1.4 ' + F + ';opacity:0;visibility:hidden;transition:opacity .2s;pointer-events:none}',
    '.am__pin:not(.mute):focus-visible .am__tip,.am__pin.on .am__tip{opacity:1;visibility:visible}',
    '.am__pin.e-r .am__tip{left:auto;right:-6px;transform:none}.am__pin.e-l .am__tip{left:-6px;transform:none}',
    '.am__pin.e-b .am__tip{bottom:auto;top:calc(100% + 9px)}',
    '.am__home{position:absolute;z-index:4;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;pointer-events:none}',
    '.am__home b{white-space:nowrap;padding:9px 16px;border-radius:2px;background:linear-gradient(170deg,#E3CB8B,#C9A35A 55%,#B08A3E);color:#1a1814;font:700 17px/1.2 ' + F + ';box-shadow:0 8px 30px rgba(0,0,0,.6)}.am__home b svg{display:none}',
    '.am__home::after{content:"";width:2px;height:18px;background:#E8D5A8}',
    '.am__credit{position:absolute;z-index:6;left:0;bottom:0;padding:3px 8px;background:rgba(20,17,13,.8);font:400 11px/1.5 Heebo,Arial,sans-serif;color:rgba(248,244,238,.75);direction:ltr}.am__credit a{color:inherit;text-decoration:underline}',
    '.am__line{fill:none;stroke:#F0DDB0;stroke-linecap:round;transition:stroke-dashoffset .8s cubic-bezier(.3,.7,.2,1)}',
    '.am__list{position:absolute;z-index:5;inset-block:0;inset-inline-start:0;width:calc(var(--g) + 390px);padding-inline-start:var(--g);padding-inline-end:70px;display:flex;flex-direction:column;justify-content:center;background:linear-gradient(to left,rgba(22,19,15,.96) 58%,rgba(22,19,15,0));pointer-events:none}[dir=ltr] .am__list{background:linear-gradient(to right,rgba(22,19,15,.96) 58%,rgba(22,19,15,0))}',
    '.am__row{pointer-events:auto;display:grid;grid-template-columns:104px 1fr;align-items:baseline;gap:14px;text-align:start;padding:13px 0;background:none;border:0;border-bottom:1px solid rgba(201,163,90,.22);color:rgba(248,244,238,.86);font:500 16px/1.4 ' + F + ';cursor:pointer;transition:color .25s}.am__row:last-child{border-bottom:0}',
    '.am__row span{order:-1;font-size:32px;line-height:1;font-weight:500;color:#C9A35A;transition:color .25s}.am__row span small{font-size:.5em;font-weight:500}.am__row span.txt{font-size:20px;line-height:1.2;font-weight:600}.am__row em{font-style:normal}.am__row:hover,.am__row.on{color:#fff}.am__row.on span{color:#F0DDB0}.am__row.on em{text-decoration:underline;text-decoration-color:var(--c);text-decoration-thickness:2px;text-underline-offset:7px}',
    '.am__note{padding:14px var(--g) 0;margin:0;font-size:13px;color:rgba(248,244,238,.68)}',
    '.am__cap{display:none}',
    '.am button:focus-visible{outline:2px solid #E8D5A8;outline-offset:2px}',
    '@media(max-width:900px){.am{padding-top:76px}.am__top{margin-bottom:22px;gap:18px}.am__label{margin-bottom:14px}.am__chips{gap:0 18px}.am__chip{font-size:15px}.am__map{height:118vw;min-height:430px;max-height:640px}.am__pin{width:36px;height:36px}.am__pin svg{width:18px;height:18px}.am__pin.sm{width:10px;height:10px}.am__home b{font-size:14px;padding:7px 11px}.am__home::after{height:13px}.am__tip{display:none}.am__far{display:none}.am__credit{font-size:9.5px;padding:2px 6px}'
      + '.am__list,[dir=ltr] .am__list{position:static;width:auto;background:none;pointer-events:auto;flex-direction:row;justify-content:flex-start;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:20px;padding:4px 20px 0;scrollbar-width:none}.am__list::-webkit-scrollbar{display:none}'
      + '.am__row,.am__row:last-child{flex:0 0 72%;scroll-snap-align:start;grid-template-columns:1fr;gap:12px;align-content:start;padding:20px 18px 22px;min-height:136px;background:#221f1a;border:0;border-top:2px solid rgba(201,163,90,.3);transition:border-color .3s,background .3s}.am__row span{font-size:46px}.am__row span.txt{font-size:30px;line-height:46px}.am__row em{font-size:17px}.am__row.on{border-top-color:var(--c);background:#2a251d}.am__row.on em{text-decoration:none}'
      + '.am__cap{position:absolute;z-index:7;top:14px;left:50%;display:block;padding:8px 16px;background:#1a1814;border:1px solid var(--c);border-radius:2px;color:#F8F4EE;font:600 15px/1.4 ' + F + ';opacity:0;transform:translate(-50%,-10px);transition:opacity .25s,transform .25s;pointer-events:none}.am__cap.show{opacity:1;transform:translate(-50%,0)}}',
    '@media(prefers-reduced-motion:reduce){.am *{transition:none!important}}'
  ].join('');
  var COL = { shop: '#D3B4E8', school: '#E3BE6E', kinder: '#E9A587', park: '#8FC79A', play: '#8DBBD0' };

  function loadScript(src) {
    return new Promise(function (ok, no) {
      if (window.VETiles) return ok();
      var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s);
    });
  }

  function loadTiles(A) {
    var Z = 14, n = Math.pow(2, Z), r = Math.PI / 180;
    var wx = function (l) { return (l + 180) / 360 * n; };
    var wy = function (l) { return (1 - Math.log(Math.tan(l * r) + 1 / Math.cos(l * r)) / Math.PI) / 2 * n; };
    var cx = wx(A.lon), cy = wy(A.lat), M = 40075016.7 * Math.cos(A.lat * r) / n;
    var proj = function (lat, lon) { return [(wx(lon) - cx) * M, (wy(lat) - cy) * M]; };
    /* drawn area in metres around the property: [west, north, east, south] */
    var B = [-1000, -560, 900, 900];
    return fetch('https://tiles.openfreemap.org/planet').then(function (q) { return q.json(); }).then(function (tj) {
      var jobs = [];
      for (var x = Math.floor(cx + B[0] / M); x <= Math.floor(cx + B[2] / M); x++)
        for (var y = Math.floor(cy + B[1] / M); y <= Math.floor(cy + B[3] / M); y++) jobs.push([x, y]);
      return Promise.all(jobs.map(function (j) {
        return fetch(tj.tiles[0].replace('{z}', Z).replace('{x}', j[0]).replace('{y}', j[1]))
          .then(function (q) { if (!q.ok) throw new Error('tile'); return q.arrayBuffer(); })
          .then(function (b) {
            var t = window.VETiles.parse(b), out = [];
            Object.keys(t.layers).forEach(function (l) {
              if (['landcover', 'landuse', 'park', 'water', 'transportation', 'transportation_name', 'building'].indexOf(l) < 0) return;
              for (var i = 0; i < t.layers[l].length; i++) {
                var f = t.layers[l].feature(i), e = t.layers[l].extent;
                var g = f.loadGeometry().map(function (ring) { return ring.map(function (p) { return [(j[0] + p.x / e - cx) * M, (j[1] + p.y / e - cy) * M]; }); });
                out.push({ l: l, p: f.properties, g: g, type: f.type });
              }
            });
            return { box: [(j[0] - cx) * M, (j[1] - cy) * M, M], f: out };
          });
      })).then(function (tiles) { return { tiles: tiles, proj: proj, B: B }; });
    });
  }

  function hits(g, B) { return g.some(function (r) { return r.some(function (p) { return p[0] > B[0] && p[0] < B[2] && p[1] > B[1] && p[1] < B[3]; }); }); }
  function path(g, close) { return g.map(function (r) { return 'M' + r.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L') + (close ? 'Z' : ''); }).join(''); }
  function centre(g) { var a = 1e9, b = 1e9, c = -1e9, d = -1e9; g.forEach(function (r) { r.forEach(function (p) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); }); }); return [(a + c) / 2, (b + d) / 2]; }

  function inside(r, q) { for (var c = false, i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > q[1]) !== (r[j][1] > q[1]) && q[0] < (r[j][0] - r[i][0]) * (q[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }

  function draw(D, lang, home, floors, keep) {
    var labelY = home[1] - (floors || 6) * 1.9;
    var own = '';
    var B = D.B, defs = '', L = { green: '', wood: '', school: '', kinder: '', play: '', water: '', roads: {}, path: '', names: {} }, blds = '', auto = [];
    D.tiles.forEach(function (t, ti) {
      defs += '<clipPath id="amc' + ti + '"><rect x="' + t.box[0].toFixed(1) + '" y="' + t.box[1].toFixed(1) + '" width="' + (t.box[2] + .6).toFixed(1) + '" height="' + (t.box[2] + .6).toFixed(1) + '"/></clipPath>';
      var clip = ' clip-path="url(#amc' + ti + ')"', acc = { green: '', wood: '', school: '', kinder: '', play: '', pitch: '', water: '' };
      t.f.forEach(function (f) {
        if (!hits(f.g, B)) return;
        var c = f.p.class;
        if (f.l === 'landcover' && c === 'grass') acc.green += path(f.g, 1);
        else if (f.l === 'landcover' && c === 'wood') acc.wood += path(f.g, 1);
        else if (f.l === 'water') acc.water += path(f.g, 1);
        else if (f.l === 'landuse') {
          if (c === 'school' || c === 'college') acc.school += path(f.g, 1);
          else if (c === 'pitch') acc.pitch += path(f.g, 1);
          else if (c === 'kindergarten' || c === 'playground') {
            var k = c === 'playground' ? 'play' : 'kinder'; acc[k] += path(f.g, 1);
            var q = centre(f.g);
            if (!auto.some(function (o) { return o.k === k && Math.hypot(o.q[0] - q[0], o.q[1] - q[1]) < (k === 'kinder' ? 62 : 34); })) auto.push({ k: k, q: q });
          }
        } else if (f.l === 'transportation' && f.type === 2) {
          if (c === 'path' || c === 'track') L.path += path(f.g);
          else if (c !== 'rail') { var w = { motorway: 'a', trunk: 'a', primary: 'a', secondary: 'a', tertiary: 'b', minor: 'c' }[c] || 'd'; L.roads[w] = (L.roads[w] || '') + path(f.g); }
        } else if (f.l === 'transportation_name' && f.type === 2) {
          var nm = lang === 'en' ? (f.p['name:en'] || f.p.name_en) : (f.p['name:he'] || f.p.name);
          nm = String(nm || '').replace(/^['"׳]+|['"׳]+$/g, '').trim();
          if (!nm || !/secondary|tertiary|minor/.test(c)) return;
          f.g.forEach(function (r) {
            for (var i = 1; i < r.length; i++) {
              var a = r[i - 1], b = r[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
              if (m[0] < B[0] + 90 || m[0] > B[2] - 90 || m[1] < B[1] + 90 || m[1] > B[3] - 90) continue;
              /* keep street names clear of the property label and of the place markers */
              if (Math.abs(m[0] - home[0]) < 180 && m[1] < labelY + 25 && m[1] > labelY - 140) continue;
              if (keep.some(function (o) { return Math.hypot(o[0] - m[0], o[1] - m[1]) < 62; })) continue;
              if (!L.names[nm] || L.names[nm].len < len) L.names[nm] = { len: len, m: m, c: c, a: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI };
            }
          });
        } else if (f.l === 'building') {
          var h = Math.min(+f.p.render_height || 8, 70), d = path(f.g.filter(function (r) { return hits([r], B); }), 1);
          f.g.forEach(function (r) { if (!own && inside(r, home)) own = tower(path([r], 1)); });
          blds += '<g data-h="' + h + '"' + clip + '>' + extrude(d, h) + '</g>';
        }
      });
      L.green += '<g' + clip + '>' + (acc.green ? '<path d="' + acc.green + '" fill="url(#amG)" stroke="#55765a" stroke-width="1"/><path d="' + acc.green + '" fill="url(#amT)"/>' : '') + (acc.wood ? '<path d="' + acc.wood + '" fill="#2f4532"/><path d="' + acc.wood + '" fill="url(#amT)"/>' : '') + '</g>';
      L.school += '<g' + clip + '>' + (acc.school ? '<path d="' + acc.school + '" fill="#C9A35A" fill-opacity=".26" stroke="#C9A35A" stroke-opacity=".8" stroke-width="1.4"/>' : '') + (acc.kinder ? '<path d="' + acc.kinder + '" fill="#E9A587" fill-opacity=".2" stroke="#E9A587" stroke-opacity=".55" stroke-width="1"/>' : '') + (acc.pitch ? '<path d="' + acc.pitch + '" fill="#6d8f5e" fill-opacity=".55" stroke="#d9e4c8" stroke-opacity=".45" stroke-width="1"/>' : '') + (acc.play ? '<path d="' + acc.play + '" fill="#8DBBD0" fill-opacity=".4"/>' : '') + '</g>';
      L.water += '<g' + clip + '><path d="' + acc.water + '" fill="#2b4a57"/></g>';
    });
    /* the property's own building: a gold tower, slightly enlarged so it reads on a phone */
    function tower(d) {
      var up = (floors || 6) * 1.45, c = centreOf(home), o = '', i = 0;
      for (var y = 0; y < up; y += .72, i++) o += '<path d="' + d + '" fill="' + (i % 2 ? '#6b5226' : '#A98440') + '" transform="translate(0 ' + (-y).toFixed(2) + ')"/>';
      return '<g transform="' + c + '"><path d="' + d + '" fill="#0b0906" fill-opacity=".55" transform="translate(13 7)"/>' + o +
        '<path d="' + d + '" fill="url(#amH)" stroke="#FFF1CC" stroke-width="1.4" transform="translate(0 ' + (-up).toFixed(1) + ')"/></g>';
    }
    function centreOf(q) { return 'translate(' + q[0] + ' ' + q[1] + ') scale(1.3) translate(' + (-q[0]) + ' ' + (-q[1]) + ')'; }
    function extrude(d, h) {
      var s = '<path d="' + d + '" fill="#0f0d0a" fill-opacity=".45" transform="translate(' + (h * .35).toFixed(1) + ' ' + (h * .2).toFixed(1) + ')"/>', top = h * .42;
      for (var o = 0; o < top; o += 1.6) s += '<path d="' + d + '" fill="#2f2920" transform="translate(0 ' + (-o).toFixed(1) + ')"/>';
      return s + '<path d="' + d + '" fill="#4d4433" stroke="#8a744a" stroke-width=".8" transform="translate(0 ' + (-top).toFixed(1) + ')"/>';
    }
    var c0 = ' gradientUnits="userSpaceOnUse" cx="' + home[0] + '" cy="' + home[1] + '"';
    defs += '<radialGradient id="amD"' + c0 + ' r="900"><stop offset="0" stop-color="#12100c" stop-opacity="0"/><stop offset=".3" stop-color="#12100c" stop-opacity=".12"/><stop offset=".62" stop-color="#12100c" stop-opacity=".58"/><stop offset="1" stop-color="#12100c" stop-opacity=".9"/></radialGradient>' +
      '<radialGradient id="amL"' + c0 + ' r="330"><stop offset="0" stop-color="#FFD98A" stop-opacity=".62"/><stop offset=".35" stop-color="#F0BE62" stop-opacity=".24"/><stop offset="1" stop-color="#F0BE62" stop-opacity="0"/></radialGradient>';
    var rings = [250, 500].map(function (r) {
      var k = Math.SQRT1_2 * r;
      return '<circle cx="' + home[0] + '" cy="' + home[1] + '" r="' + r + '" fill="none" stroke="#E8D5A8" stroke-opacity=".5" stroke-width="1.3" stroke-dasharray="2 7" stroke-linecap="round"/>' +
        '<text class="am__ring" x="' + (home[0] - k).toFixed(0) + '" y="' + (home[1] + k).toFixed(0) + '" text-anchor="middle" dy=".35em" direction="' + (lang === 'en' ? 'ltr' : 'rtl') + '" font-family="Noto Serif Hebrew,Georgia,serif" font-weight="600" fill="#E8D5A8" stroke="#16130f" stroke-width="5" paint-order="stroke" stroke-linejoin="round">' + r + ' ' + (lang === 'en' ? 'm' : 'מ׳') + '</text>';
    }).join('');
    defs += '<linearGradient id="amH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EBD49A"/><stop offset="1" stop-color="#B98F3F"/></linearGradient><linearGradient id="amG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3f5c43"/><stop offset="1" stop-color="#314a36"/></linearGradient>' +
      '<pattern id="amT" width="34" height="30" patternUnits="userSpaceOnUse"><g fill="#1f3324" fill-opacity=".55"><circle cx="9.500" cy="10" r="4.200"/><circle cx="26.500" cy="23" r="3.400"/></g><g fill="#6f9c74" fill-opacity=".75"><circle cx="8" cy="8" r="3.800"/><circle cx="25" cy="21" r="3"/></g></pattern>';
    var W = { a: [19, '#6f5c38'], b: [14, '#544830'], c: [9.5, '#3f382b'], d: [5, '#352f25'] }, casing = '', fill = '';
    ['d', 'c', 'b', 'a'].forEach(function (k) {
      if (!L.roads[k]) return;
      casing += '<path d="' + L.roads[k] + '" stroke="#12100c" stroke-width="' + (W[k][0] + 3) + '"/>';
      fill += '<path d="' + L.roads[k] + '" stroke="' + W[k][1] + '" stroke-width="' + W[k][0] + '"/>';
    });
    var used = [], names = Object.keys(L.names).sort(function (a, b) { return ({ secondary: 0, tertiary: 1 }[L.names[a].c] || 2) - ({ secondary: 0, tertiary: 1 }[L.names[b].c] || 2) || L.names[b].len - L.names[a].len; }).map(function (k) {
      var o = L.names[k], a = o.a; if (a > 90) a -= 180; if (a < -90) a += 180;
      if (o.len < k.length * 5 || used.some(function (u) { return Math.hypot(u[0] - o.m[0], u[1] - o.m[1]) < 95; })) return '';
      used.push(o.m);
      var far = !/secondary|tertiary/.test(o.c) && Math.hypot(o.m[0] - home[0], o.m[1] - home[1]) > 300;
      return '<text' + (far ? ' class="am__far"' : '') + ' transform="translate(' + o.m[0].toFixed(1) + ' ' + o.m[1].toFixed(1) + ') rotate(' + a.toFixed(1) + ')" dy=".34em">' + esc(k) + '</text>';
    }).join('');
    var svg = '<defs>' + defs + '</defs><rect x="' + B[0] + '" y="' + B[1] + '" width="' + (B[2] - B[0]) + '" height="' + (B[3] - B[1]) + '" fill="#26221b"/>' +
      L.green + L.water + L.school +
      '<path d="' + L.path + '" fill="none" stroke="#b79f6c" stroke-opacity=".5" stroke-width="2" stroke-dasharray="5 5"/>' +
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' + casing + fill + '</g>' + blds +
      /* the home is the light source: the city fades away from it, with distance rings around */
      '<rect x="' + B[0] + '" y="' + B[1] + '" width="' + (B[2] - B[0]) + '" height="' + (B[3] - B[1]) + '" fill="url(#amD)"/><circle cx="' + home[0] + '" cy="' + home[1] + '" r="330" fill="url(#amL)"/>' + rings +
      '<path class="am__line"/>' + own +
      '<g class="am__names" direction="' + (lang === 'en' ? 'ltr' : 'rtl') + '" text-anchor="middle" font-family="Noto Serif Hebrew,Georgia,serif" font-weight="500" fill="#EADFC6" stroke="#1a1814" stroke-width="3.500" paint-order="stroke" stroke-linejoin="round">' + names + '</g>';
    return { svg: svg, auto: auto };
  }

  window.VEAreaMap = {
    has: function (id) { return !!AREAS[id]; },
    mount: function (host, id, lang) {
      var A = AREAS[id]; if (!A || !host) return Promise.resolve(false);
      lang = lang === 'en' ? 'en' : 'he'; var t = T[lang];
      if (!document.getElementById('am-css')) { var st = document.createElement('style'); st.id = 'am-css'; st.textContent = CSS; document.head.appendChild(st); }
      return loadScript('vendor/vector-tile.min.js?v=2').then(function () { return loadTiles(A); }).then(function (D) {
        var H = A.home || [0, 0], at = function (o) { return o.at || D.proj(o.lat, o.lon); }, R = draw(D, lang, H, A.floors, A.places.map(function (o) { return o.mark || at(o); })), roof = [H[0], H[1] - (A.floors || 6) * 1.45 * 1.3], nm = function (o) { return lang === 'en' ? o.name_en : o.name; };
        var pts = A.places.map(function (o) { var q = at(o); return { k: o.type, mark: o.mark, ic: o.icon || o.type, q: q, name: nm(o), near: lang === 'en' ? o.near_en : o.near, d: Math.round(Math.hypot(q[0] - H[0], q[1] - H[1]) / 10) * 10, big: 1 }; });
        pts.sort(function (a, b) { return a.d - b.d; });
        var all = pts.concat(R.auto.filter(function (o) { return !pts.some(function (p) { return p.k === 'park' && o.k === 'play' && Math.hypot(p.q[0] - o.q[0], p.q[1] - o.q[1]) < 30; }); }).map(function (o) { return { k: o.k, ic: o.k, q: o.q, name: o.k === 'kinder' ? t.kinder1 : t.play1 }; }));
        var nP = pts.filter(function (o) { return o.k === 'park'; }).length, nS = pts.filter(function (o) { return o.k === 'school'; }).length, far = pts.length ? pts[pts.length - 1].d : 0;
        host.innerHTML = '<section class="am" aria-label="' + t.aria + '"><div class="am__top"><div><span class="am__label">' + t.label + '</span><h2><span>' + (pts.some(function (o) { return o.near; }) ? t.mall : t.label) + '</span><span>' + [nP ? t.parks(nP) : '', nS ? t.schools(nS) : ''].filter(Boolean).join(t.and) + ' ' + t.upto(far) + '</span></h2></div>' +
          '<div class="am__chips" role="group" aria-label="' + t.filter + '">' + (pts.some(function (o) { return o.k === 'shop'; }) ? ['shop'] : []).concat(['park', 'school', 'kinder', 'play']).map(function (k) { return '<button type="button" class="am__chip" style="--c:' + COL[k] + '" data-k="' + k + '" aria-pressed="true"><i></i>' + t[k] + '</button>'; }).join('') + '</div></div>' +
          '<div class="am__map"><svg preserveAspectRatio="none" aria-hidden="true">' + R.svg + '</svg>' +
          all.map(function (o, i) { return '<button type="button" class="am__pin' + (o.big ? '' : ' sm') + '" style="--c:' + COL[o.k] + '" data-i="' + i + '" data-k="' + o.k + '" aria-label="' + esc(o.name) + (o.near ? ', ' + esc(o.near) : o.d ? ', ' + o.d + ' ' + t.m : '') + '">' + icon(o.ic) + '<span class="am__tip">' + esc(o.name) + '</span></button>'; }).join('') +
          '<div class="am__cap" aria-live="polite"></div><div class="am__home"><b>' + esc(lang === 'en' ? A.pin_en : A.pin) + '</b></div>' +
          '<div class="am__credit">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> · <a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a></div></div>' +
          '<div class="am__list">' + pts.map(function (o, i) { return '<button type="button" class="am__row" style="--c:' + COL[o.k] + '" data-i="' + i + '"><em>' + esc(o.name) + '</em><span' + (o.near ? ' class="txt">' + esc(o.near) : '>' + o.d + ' <small>' + t.m + '</small>') + '</span></button>'; }).join('') + '</div><p class="am__note">' + t.air + '</p></section>';
        var cap = host.querySelector('.am__cap'), box = host.querySelector('.am__map'), list = host.querySelector('.am__list'), sec = host.querySelector('.am'), svg = box.querySelector('svg'), line = svg.querySelector('.am__line'),
          pins = [].slice.call(host.querySelectorAll('.am__pin')), rows = [].slice.call(host.querySelectorAll('.am__row')), cur = -1, px = 1, phone = false;
        /* frame that holds the home and every named place, whatever the screen shape */
        var E = pts.concat([{ q: [roof[0], roof[1] - 70] }, { q: H }]).reduce(function (e, o) { var q = o.mark || o.q; return [Math.min(e[0], q[0]), Math.min(e[1], q[1]), Math.max(e[2], q[0]), Math.max(e[3], q[1])]; }, [1e9, 1e9, -1e9, -1e9]);
        function lay() {
          phone = window.innerWidth <= 900;
          /* on a computer the list sits on the map itself, on the reading side */
          if (phone && list.parentNode === box) sec.insertBefore(list, sec.querySelector('.am__note')); else if (!phone && list.parentNode !== box) box.appendChild(list);
          var W = box.clientWidth, HH = box.clientHeight, side = phone ? 0 : list.offsetWidth - 60, pad = phone ? 34 : 80;
          px = Math.max((E[2] - E[0]) / (W - side - pad * 2), (E[3] - E[1]) / (HH - pad * 1.6));
          px = Math.min(px, (D.B[2] - D.B[0]) / W, (D.B[3] - D.B[1]) / HH);
          var cxp = side && lang !== 'en' ? (W - side) / 2 : side + (W - side) / 2, w = W * px, h = HH * px;
          var x0 = Math.max(D.B[0], Math.min(D.B[2] - w, (E[0] + E[2]) / 2 - cxp * px)), y0 = Math.max(D.B[1], Math.min(D.B[3] - h, (E[1] + E[3]) / 2 - h / 2));
          svg.setAttribute('viewBox', [x0, y0, w, h].join(' '));
          svg.querySelector('.am__names').setAttribute('font-size', (phone ? 10.5 : 13) * px); line.setAttribute('stroke-width', 3 * px);
          svg.querySelectorAll('.am__ring').forEach(function (r) { r.setAttribute('font-size', (phone ? 11 : 14) * px); });
          var put = function (el, q) { var X = (q[0] - x0) / w * 100, Y = (q[1] - y0) / h * 100, out = X < 2 || X > 98 || Y < 3 || Y > 97; el.style.left = X + '%'; el.style.top = Y + '%'; el.style.display = out ? 'none' : ''; el.classList.toggle('e-r', X > 78); el.classList.toggle('e-l', X < 22); el.classList.toggle('e-b', Math.abs(q[0] - H[0]) < 190 * px && q[1] < H[1] + 80 && q[1] > roof[1] - 90 * px); };
          /* small dots merge with their own kind when they touch, or step off a neighbour */
          var set = [];
          pins.forEach(function (p) {
            var o = all[+p.dataset.i], q = (o.mark || o.q).slice(), twin = false;
            if (!o.big) set.forEach(function (u) {
              var gap = (u.big ? 30 : 20) * px, dx = q[0] - u.q[0], dy = q[1] - u.q[1], l = Math.hypot(dx, dy) || 1;
              if (l >= gap) return;
              if (u.k === o.k && !u.big) twin = true; else q = [u.q[0] + dx / l * gap, u.q[1] + dy / l * gap];
            });
            put(p, q); if (twin) p.style.display = 'none'; else set.push({ q: q, k: o.k, big: o.big });
          });
          put(host.querySelector('.am__home'), [roof[0], roof[1] - 20]); if (cur >= 0) ray(cur, true);
        }
        /* a gold line from the home to the chosen place */
        function ray(i, still) {
          var o = all[i]; if (!o || !o.big || o.near) { line.style.opacity = 0; return; }
          var a = [H[0], H[1]], b = o.mark || o.q, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = [b[0] - u[0] * 22 * px, b[1] - u[1] * 22 * px], bend = Math.min(l * .16, 60);
          line.setAttribute('d', 'M' + a + 'Q' + [(a[0] + e[0]) / 2 - u[1] * bend, (a[1] + e[1]) / 2 + u[0] * bend] + ' ' + e);
          var n = line.getTotalLength(); line.style.transition = 'none'; line.style.opacity = 1; line.style.strokeDasharray = n; line.style.strokeDashoffset = still ? 0 : n;
          if (!still) { line.getBoundingClientRect(); line.style.transition = ''; line.style.strokeDashoffset = 0; }
        }
        function set(i, from) {
          var was = cur; if (i === cur) return; cur = i;
          pins.forEach(function (p) { p.classList.toggle('on', +p.dataset.i === i); p.classList.toggle('mute', i < 0 && +p.dataset.i === was); });
          rows.forEach(function (r) { r.classList.toggle('on', +r.dataset.i === i); });
          ray(i); var o = all[i]; cap.classList.toggle('show', !!o && !o.big); if (o && !o.big) { cap.style.setProperty('--c', COL[o.k]); cap.textContent = o.name; }
          if (phone && o && o.big && from !== 'swipe') { hold = Date.now() + 700; var r = rows[i], L = list.getBoundingClientRect(), Q = r.getBoundingClientRect(); list.scrollBy({ left: lang === 'en' ? Q.left - L.left - 20 : Q.right - L.right + 20, behavior: 'smooth' }); }
        }
        var hold = 0, tick = 0;
        lay(); window.addEventListener('resize', lay, { passive: true });
        /* a second click on the same place turns it off, even while the pointer is still on it */
        pins.concat(rows).forEach(function (b) { b.addEventListener('click', function (e) { e.stopPropagation(); var i = +b.dataset.i; set(i === cur ? -1 : i); }); });
        pins.forEach(function (p) { ['pointerleave', 'blur'].forEach(function (v) { p.addEventListener(v, function () { p.classList.remove('mute'); }); }); });
        box.addEventListener('click', function (e) { if (!e.target.closest('a')) set(-1); });
        /* on a phone, swiping the cards moves the line on the map */
        list.addEventListener('scroll', function () {
          if (!phone || Date.now() < hold) return; clearTimeout(tick);
          tick = setTimeout(function () { var L = list.getBoundingClientRect(), best = 0, bd = 1e9; rows.forEach(function (r, i) { var Q = r.getBoundingClientRect(), d = Math.abs(lang === 'en' ? Q.left - L.left - 20 : L.right - Q.right - 20); if (d < bd) { bd = d; best = i; } }); set(best, 'swipe'); }, 90);
        }, { passive: true });
        host.querySelectorAll('.am__chip').forEach(function (c) { c.addEventListener('click', function () { var on = c.getAttribute('aria-pressed') !== 'true'; c.setAttribute('aria-pressed', on); pins.forEach(function (p) { if (p.dataset.k === c.dataset.k) p.classList.toggle('off', !on); }); if (!on && cur >= 0 && all[cur].k === c.dataset.k) set(-1); }); });
        /* the nearest place lights up once, when the map comes into view */
        if (pts.length && 'IntersectionObserver' in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); if (cur < 0) set(0, 'swipe'); } }, { threshold: .45 }); io.observe(box); }
        return true;
      }).catch(function (e) { console.warn('[ViewEstate] area map', e); host.innerHTML = ''; return false; });
    }
  };
})();

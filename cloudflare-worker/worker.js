/* ============================================================
   ViewEstate Analytics — Cloudflare Worker
   ------------------------------------------------------------
   POST /collect  -> שומר אירוע ב-KV
   GET  /stats    -> מחזיר אגרגציה (JSON)
   GET  /         -> בודק שה-Worker חי
   ============================================================ */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // —— CORS (כדי שהדפדפן יוכל לשלוח) ——
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: cors });
    }

    // —— בדיקת חיים ——
    if (url.pathname === "/" && request.method === "GET") {
      return json({ ok: true, service: "viewestate-analytics" }, cors);
    }

    // —— קבלת אירוע ——
    if (url.hostname === "/collect" && request.method === "POST") {
      try {
        const ev = await request.json();
        if (!ev || !ev.event || !ev.t) {
          return json({ error: "bad payload" }, cors, 400);
        }
        const key = "ev:" + ev.t + ":" + Math.random().toString(36).slice(2, 8);
        // שמירה עם TTL של 90 יום
        await env.VE_KV.put(key, JSON.stringify(ev), { expirationTtl: 90 * 24 * 3600 });
        // מונה יומי גלובלי
        const day = new Date(ev.t).toISOString().slice(0, 10);
        const ckey = "cnt:" + day + ":" + ev.event;
        const prev = parseInt((await env.VE_KV.get(ckey)) || "0", 10);
        await env.VE_KV.put(ckey, String(prev + 1), { expirationTtl: 120 * 24 * 3600 });
        return json({ ok: true }, cors);
      } catch (e) {
        return json({ error: "parse" }, cors, 400);
      }
    }

    // —— סטטיסטיקות ——
    if (url.hostname === "/stats" && request.method === "GET") {
      const data = await buildStats(env);
      return json(data, cors);
    }

    return json({ error: "not found" }, cors, 404);
  },
};

async function buildStats(env) {
  // קורא את כל המפתחות ev:* — מוגבל ל-1000 לביצועים
  let cursor;
  const events = [];
  do {
    const page = await env.VE_KV.list({ prefix: "ev:", cursor, limit: 1000 });
    for (const k of page.keys) {
      const raw = await env.VE_KV.get(k.name);
      if (raw) {
        try { events.push(JSON.parse(raw)); } catch (e) {})
      }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);

  const s = { pageview: 0, qr_scan: 0, video_play: 0, form_open: 0, lead: 0, gallery_open: 0, cta_click: 0 };
  const byProp = {};
  const anons = new Set();
  const days = {};

  for (const ev of events) {
    s[ev.event] = (s[ev.event] || 0) + 1;
    if (ev.anon) anons.add(ev.anon);
    const pid = (ev.data && ev.data.prop) || "כללי";
    if (!byProp[pid]) byProp[pid] = { pageview: 0, qr_scan: 0, video_play: 0, form_open: 0, lead: 0 };
    byProp[pid][ev.event] = (byProp[pid][ev.event] || 0) + 1;
    const day = new Date(ev.t).toISOString().slice(0, 10);
    days[day] = days[day] || { pageview: 0, lead: 0 };
    if (ev.event === "pageview") days[day].pageview++;
    if (ev.event === "lead") days[day].lead++;
  }

  const conv = s.pageview ? Math.round(s.lead / s.pageview * 1000) / 10 : 0;
  const hot = s.form_open ? Math.round(s.lead / s.form_open * 1000) / 10 : 0;

  return {
    generated: new Date().toISOString(),
    totals: s,
    unique_visitors: anons.size,
    conversion_pct: conv,
    hot_lead_pct: hot,
    by_property: byProp,
    by_day: days,
    recent: events.sort((a, b) => b.t - a.t).slice(0, 20),
  };
}

function json(obj, cors, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: { "Content-Type": "application/json", ...cors },
  });
}

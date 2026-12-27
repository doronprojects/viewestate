const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const MAX_EVENTS = 2000;
const STORE_KEY = "events";

function json(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ "Content-Type": "application/json; charset=utf-8" }, CORS),
  });
}

function deviceOf(value) {
  var d = String(value || "").toLowerCase();
  if (d === "mobile" || d === "desktop") return d;
  return d || "desktop";
}

function normalize(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  var name = input.event || input.name || input.event_name;
  if (!name || typeof name !== "string") return null;
  var pid = input.property_id || (input.data && input.data.prop) || input.prop || "unknown";
  var ts = input.timestamp || input.t || new Date().toISOString();
  var anon = input.anon || input.anon_id || input.anonymous_id || "anon";
  return {
    event: String(name).slice(0, 80),
    property_id: String(pid).slice(0, 120),
    channel: input.channel == null ? "" : String(input.channel).slice(0, 40),
    timestamp: String(ts).slice(0, 40),
    t: String(ts).slice(0, 40),
    anon: String(anon).slice(0, 80),
    device: deviceOf(input.device),
    data: { prop: String(pid).slice(0, 120) },
  };
}

async function readEvents(env) {
  var raw = await env.VE_EVENTS.get(STORE_KEY);
  if (!raw) return [];
  try {
    var parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

async function handlePost(request, env) {
  if (!env || !env.VE_EVENTS) return json({ error: "KV binding VE_EVENTS is missing" }, 500);
  var body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: "Invalid JSON" }, 400);
  }
  var items = Array.isArray(body) ? body : [body];
  var saved = [];
  for (var i = 0; i < items.length; i++) {
    var ev = normalize(items[i]);
    if (ev) saved.push(ev);
  }
  if (!saved.length) return json({ error: "No valid event" }, 400);
  var events = await readEvents(env);
  events = events.concat(saved);
  if (events.length > MAX_EVENTS) events = events.slice(events.length - MAX_EVENTS);
  await env.VE_EVENTS.put(STORE_KEY, JSON.stringify(events));
  return json({ ok: true, stored: saved.length, events: saved }, 201);
}

async function handleGet(request, env, url) {
  if (!env || !env.VE_EVENTS) return json({ error: "KV binding VE_EVENTS is missing" }, 500);
  var events = await readEvents(env);
  var propertyId = url.searchParams.get("property_id");
  if (propertyId) {
    events = events.filter(function (e) {
      return e && (e.property_id === propertyId || (e.data && e.data.prop === propertyId));
    });
  }
  var limit = parseInt(url.searchParams.get("limit") || "", 10);
  if (!isFinite(limit) || limit <= 0) limit = MAX_EVENTS;
  if (limit > MAX_EVENTS) limit = MAX_EVENTS;
  if (events.length > limit) events = events.slice(events.length - limit);
  return json({ ok: true, count: events.length, events: events });
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }
    var url = new URL(request.url);
    var path = url.pathname.replace(/\/+$/, "") || "/";
    if (request.method === "POST" && (path === "/" || path === "/events")) {
      return handlePost(request, env);
    }
    if (request.method === "GET" && (path === "/" || path === "/events")) {
      return handleGet(request, env, url);
    }
    return json({ error: "Not found" }, 404);
  },
};

# ViewEstate Analytics — הוראות התקנה

Cloudflare Worker stores ViewEstate events in KV and serves them to `stats.html`.

## 1. Create the KV namespace

In the Cloudflare dashboard: **Workers & Pages → KV → Create namespace**, named `VE_EVENTS`.

Or with Wrangler:

```bash
wrangler kv namespace create VE_EVENTS
```

## 2. Create the Worker and bind KV

1. **Workers & Pages → Create → Create Worker**.
2. Delete the starter code and paste `cloudflare-worker/worker.js`.
3. **Settings → Variables → KV Namespace Bindings → Add binding**:
   - Variable name: `VE_EVENTS`
   - KV namespace: the `VE_EVENTS` namespace created above.

The Worker reads `env.VE_EVENTS`. If that binding is missing, event requests return HTTP 500 JSON.

## 3. Deploy

Deploy the Worker. Cloudflare gives a URL like:

`https://viewestate-analytics.<account>.workers.dev`

## 4. Route or custom domain

Use the `workers.dev` route, or add a custom domain such as `analytics.viewestate.co.il`.

## 5. Point the site at the Worker

Copy the Worker URL and set it in `property.html`, right before `tracking.js` is loaded:

```html
<script>
  window.VE_ANALYTICS_ENDPOINT = "https://viewestate-analytics.<account>.workers.dev";
</script>
```

The committed placeholder is:

```js
window.VE_ANALYTICS_ENDPOINT = "https://viewestate-analytics.YOUR_SUBDOMAIN.workers.dev";
```

While the URL still contains `YOUR_SUBDOMAIN`, `tracking.js` does not POST events, and `stats.html` stays in local mode.

`stats.html` uses the same variable if it is set on that page. It also accepts `?endpoint=https://...` or `localStorage.ve_analytics_endpoint`.

## Event schema

`tracking.js` and `stats.html` use these fields:

| Field | Meaning |
| --- | --- |
| `event` | Event name: `pageview`, `qr_scan`, `video_play`, `form_open`, `lead`, and any other tracked name |
| `property_id` | Property id from `?id=` |
| `channel` | Lead channel, for example `form` or `whatsapp`; empty otherwise |
| `timestamp` | ISO time |
| `t` | Same time, kept for the dashboard |
| `anon` | Anonymous visitor id |
| `device` | `mobile` or `desktop` |
| `data.prop` | Same property id, kept for the dashboard |

## POST /events

`POST /events` and `POST /` accept one JSON event, or an array of events.

Example:

```json
{
  "event": "pageview",
  "property_id": "herzliya-gold",
  "channel": "",
  "timestamp": "2026-12-27T16:00:00.000Z",
  "anon": "a1b2c3",
  "device": "mobile"
}
```

Success response: HTTP 201

```json
{ "ok": true, "stored": 1, "events": [ ... ] }
```

The Worker keeps the latest 2000 events in KV key `events`.

## GET /events

`GET /events` and `GET /` return recent events:

```json
{ "ok": true, "count": 2, "events": [ ... ] }
```

Optional query filters:

- `?limit=100` — newest N events, maximum 2000
- `?property_id=herzliya-gold` — only that property

## CORS

Every response includes:

- `Access-Control-Allow-Origin: *`
- `Access-Control-Allow-Methods: GET, POST, OPTIONS`
- `Access-Control-Allow-Headers: Content-Type`

`OPTIONS` preflight returns `204`.

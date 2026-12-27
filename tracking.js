/* ============================================================
   ViewEstate — מערכת מעקב והמרות
   ------------------------------------------------------------
   עוקב אחרי: כניסות לדף, סריקות QR, השמעות וידאו,
   פתיחת טופס, שליחת ליד. שולח אירועים ל-endpoint.
   ============================================================ */

(function () {
  "use strict";

  var ENDPOINT = window.VE_ANALYTICS_ENDPOINT || ""; // למשל Cloudflare Worker / Supabase
  var LS_KEY = "ve_anon_id";
  var SESSION_KEY = "ve_session";

  function getAnonId() {
    var id = localStorage.getItem(LS_KEY);
    if (!id) {
      id = "a_" + Math.random().toString(36).slice(2, 11) + Date.now().toString(36);
      localStorage.setItem(LS_KEY, id);
    }
    return id;
  }

  function getSessionId() {
    var s = sessionStorage.getItem(SESSION_KEY);
    if (!s) {
      s = "s_" + Math.random().toString(36).slice(2, 11);
      sessionStorage.setItem(SESSION_KEY, s);
    }
    return s;
  }

  function params() {
    var p = {};
    try {
      var sp = new URLSearchParams(location.search);
      sp.forEach(function (v, k) { p[k] = v; });
    } catch (e) {}
    return p;
  }

  function device() {
    var ua = navigator.userAgent || "";
    var mobile = /Mobi|Android|iPhone|iPad/i.test(ua);
    return mobile ? "mobile" : "desktop";
  }

  function send(event, data) {
    var payload = {
      event: event,
      t: Date.now(),
      anon: getAnonId(),
      session: getSessionId(),
      page: location.hostname + location.pathname + location.search,
      referrer: document.referrer || "",
      device: device(),
      data: data || {}
    };
    // local buffer for offline / no-endpoint mode
    try {
      var buf = JSON.parse(localStorage.getItem("ve_events") || "[]");
      buf.push(payload);
      if (buf.length > 500) buf = buf.slice(-500);
      localStorage.setItem("ve_events", JSON.stringify(buf));
    } catch (e) {}
    if (!ENDPOINT) return;
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon(ENDPOINT, JSON.stringify(payload));
      } else {
        fetch(ENDPOINT, { method: "POST", body: JSON.stringify(payload), keepalive: true });
      }
    } catch (e) {}
  }

  // —— public API ——
  window.veTrack = {
    pageview: function () {
      var p = params();
      send("pageview", {
        qr: !!p.qr,
        prop: p.id || p.property || "",
        utm_source: p.utm_source || "",
        utm_medium: p.utm_medium || ""
      });
    },
    qrScan: function (propId) {
      send("qr_scan", { prop: propId || params().id || "" });
    },
    videoPlay: function (propId) {
      send("video_play", { prop: propId || "" });
    },
    videoQuartile: function (propId, q) {
      send("video_quartile", { prop: propId || "", q: q });
    },
    galleryOpen: function (propId, idx) {
      send("gallery_open", { prop: propId || "", idx: idx });
    },
    formOpen: function (propId) {
      send("form_open", { prop: propId || "" });
    },
    lead: function (propId, channel) {
      send("lead", { prop: propId || "", channel: channel || "whatsapp" });
    },
    ctaClick: function (propId, label) {
      send("cta_click", { prop: propId || "", label: label || "" });
    }
  };

  // auto pageview
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { window.veTrack.pageview(); });
  } else {
    window.veTrack.pageview();
  }

  // QR detection: ?qr=1 on property page
  var p = params();
  if (p.qr) window.veTrack.qrScan(p.id || p.property || "unknown");

})();
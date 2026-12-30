/* ============================================================
   ViewEstate — מעקב פשוט עם Google Analytics 4
   ------------------------------------------------------------
   דורש: שורת gtag ב-property.html עם מזהה המדידה שלך
   ============================================================ */
(function () {
  "use strict";

  function params() {
    var p = {};
    try {
      var sp = new URLSearchParams(location.search);
      sp.forEach(function (v, k) { p[k] = v; });
    } catch (e) {}
    return p;
  }

  var p = params();
  var propId = p.id || p.property || "unknown";

  function anonId() {
    try {
      var id = localStorage.getItem("ve_anon");
      if (!id) {
        id = "a" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
        localStorage.setItem("ve_anon", id);
      }
      return id;
    } catch (e) {
      return "anon";
    }
  }

  function device() {
    try {
      if (window.matchMedia && matchMedia("(max-width: 900px), (pointer: coarse)").matches) return "mobile";
    } catch (e) {}
    return "desktop";
  }

  function record(name, extra) {
    extra = extra || {};
    var pid = extra.property_id || propId;
    var ts = new Date().toISOString();
    var ev = {
      event: name,
      property_id: pid,
      channel: extra.channel || "",
      timestamp: ts,
      t: ts,
      anon: anonId(),
      device: device(),
      data: { prop: pid }
    };
    try {
      var arr = JSON.parse(localStorage.getItem("ve_events") || "[]");
      if (!Array.isArray(arr)) arr = [];
      arr.push(ev);
      if (arr.length > 500) arr = arr.slice(arr.length - 500);
      localStorage.setItem("ve_events", JSON.stringify(arr));
    } catch (e) {}
    try {
      var endpoint = window.VE_ANALYTICS_ENDPOINT;
      if (endpoint && String(endpoint).trim() && String(endpoint).indexOf("YOUR_SUBDOMAIN") === -1) {
        var base = String(endpoint).trim().replace(/\/+$/, "");
        var url = /\/events$/.test(base) ? base : base + "/events";
        fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(ev),
          keepalive: true
        }).catch(function () {});
      }
    } catch (e) {}
  }

  // שליחה לגיליון של דורון: כניסות, סריקות ולחיצות על וואטסאפ
  function toSheet(name) {
    var url = String(window.VE_LEADS_ENDPOINT || "");
    if (url.indexOf("https://") !== 0) return;
    try {
      fetch(url, {
        method: "POST", mode: "no-cors", keepalive: true,
        body: JSON.stringify({ type: "event", event: name, property_id: propId, anon: anonId(), device: device() })
      }).catch(function () {});
    } catch (e) {}
  }

  function track(name, extra) {
    if (typeof gtag === "function") {
      gtag("event", name, extra || {});
    }
    record(name, extra || {});
  }

  // כניסה לדף — נשמר מקומית ובשרת האנליטיקה, בלי לשנות את התנהגות gtag
  record("pageview", { property_id: propId });
  toSheet("pageview");

  // סריקת QR
  if (p.qr) {
    track("qr_scan", { property_id: propId });
    toSheet("qr_scan");
  }

  function bindPageEvents() {
    var videos = document.querySelectorAll("video");
    videos.forEach(function (v) {
      v.addEventListener("play", function () {
        track("video_play", { property_id: propId });
      }, { once: true });
    });

    // פתיחת טופס / לחיצה על וואטסאפ
    var form = document.querySelector("form");
    if (form) {
      form.addEventListener("submit", function () {
        track("lead", { property_id: propId, channel: "form" });
      });
    }
    var waLinks = document.querySelectorAll('a[href*="whatsapp"], a[href*="wa.me"]');
    waLinks.forEach(function (a) {
      a.addEventListener("click", function () {
        track("lead", { property_id: propId, channel: "whatsapp" });
        toSheet("whatsapp_click");
      });
    });

    // פתיחת טופס (גלילה אליו)
    var formSection = document.querySelector(".lead-form, .contact-form, #contact");
    if (formSection && "IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            track("form_open", { property_id: propId });
            io.disconnect();
          }
        });
      }, { threshold: 0.3 });
      io.observe(formSection);
    }
  }

  // השמעת וידאו — מחפש video element
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindPageEvents);
  } else {
    bindPageEvents();
  }
})();

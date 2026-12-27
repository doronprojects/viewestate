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
    } catch (e) {})
    return p;
  }

  function track(name, params) {
    if (typeof gtag === "function") {
      gtag("event", name, params || {});
    }
  }

  var p = params();
  var propId = p.id || p.property || "unknown";

  // סריקת QR
  if (p.qr) {
    track("qr_scan", { property_id: propId });
  }

  // השמעת וידאו — מחפש video element
  document.addEventListener("DOMContentLoaded", function () {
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
    var waLinks = document.querySelectorAll('a[href*="whatsapp"], a[href*="wa.me"]'');
    waLinks.forEach(function (a) {
      a.addEventListener("click", function () {
        track("lead", { property_id: propId, channel: "whatsapp" });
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
  });
})();

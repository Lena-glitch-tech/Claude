/* Glintfox countdown bar block: accessible countdown + copy-code button (no dependencies). */
(function () {
  function pad(n) { return String(n).padStart(2, "0"); }
  function parts(ms) { var t = Math.max(0, Math.floor(ms / 1000)); return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 }; }
  /* Units in the shopper's language ("3 days", "3 Tage", "3j"), with its plural rules. */
  function unit(lang, n, u, long) {
    if (!n) return "";
    try { return new Intl.NumberFormat(lang, { style: "unit", unit: u, unitDisplay: long ? "long" : "narrow" }).format(n); }
    catch (e) { return n + (long ? " " + u + (n === 1 ? "" : "s") : u.charAt(0)); }
  }
  function words(lang, p) {
    return [unit(lang, p.d, "day", 1), unit(lang, p.h, "hour", 1), unit(lang, p.m, "minute", 1)].filter(Boolean).join(", ");
  }
  function init(root) {
    root.querySelectorAll("[data-glintfox-countdown]:not([data-ready])").forEach(function (el) {
      el.setAttribute("data-ready", "");
      var end = Date.parse(el.getAttribute("data-glintfox-countdown"));
      var vis = el.children[0], sr = el.children[1], lastMin = -1;
      var paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
      var lang = el.getAttribute("data-lang") || document.documentElement.lang || undefined;
      var endsIn = el.getAttribute("data-ends-in") || "Ends in {time}";
      var soon = el.getAttribute("data-soon") || "Ends in less than a minute";
      function spoken(p) { var w = words(lang, p); return w ? endsIn.replace("{time}", w) : soon; }
      if (!isFinite(end)) return el.remove();
      function tick() {
        var left = end - Date.now();
        if (left <= 0) { vis.textContent = el.getAttribute("data-ended"); sr.textContent = vis.textContent; clearInterval(timer); return; }
        var p = parts(left), min = Math.floor(left / 60000);
        if (min !== lastMin) { lastMin = min; sr.textContent = spoken(p); }
        vis.textContent = paused ? words(lang, p) || soon : (p.d ? unit(lang, p.d, "day") + " " : "") + pad(p.h) + ":" + pad(p.m) + ":" + pad(p.s);
      }
      tick();
      var timer = setInterval(function () { if (!document.hidden) tick(); }, paused ? 60000 : 1000);
    });
    root.querySelectorAll("[data-glintfox-copy]:not([data-ready])").forEach(function (btn) {
      btn.setAttribute("data-ready", "");
      btn.addEventListener("click", function () {
        var code = btn.getAttribute("data-glintfox-copy");
        var status = btn.nextElementSibling;
        (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(function () {
          btn.textContent = btn.getAttribute("data-copied");
          if (status) status.textContent = (btn.getAttribute("data-copied-sr") || "{code}").replace("{code}", code);
          setTimeout(function () { btn.textContent = code; }, 2000);
        }, function () {});
      });
    });
  }
  init(document);
  document.addEventListener("shopify:section:load", function (e) { init(e.target); });
})();

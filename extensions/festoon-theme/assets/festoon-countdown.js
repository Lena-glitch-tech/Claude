/* Festoon countdown bar block: accessible countdown + copy-code button (no dependencies). */
(function () {
  function pad(n) { return String(n).padStart(2, "0"); }
  function parts(ms) { var t = Math.max(0, Math.floor(ms / 1000)); return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 }; }
  function spoken(p) {
    var w = [];
    if (p.d) w.push(p.d + (p.d === 1 ? " day" : " days"));
    if (p.h) w.push(p.h + (p.h === 1 ? " hour" : " hours"));
    if (p.m) w.push(p.m + (p.m === 1 ? " minute" : " minutes"));
    return w.length ? "Ends in " + w.join(", ") : "Ends in less than a minute";
  }
  function init(root) {
    root.querySelectorAll("[data-festoon-countdown]:not([data-ready])").forEach(function (el) {
      el.setAttribute("data-ready", "");
      var end = Date.parse(el.getAttribute("data-festoon-countdown"));
      var vis = el.children[0], sr = el.children[1], lastMin = -1;
      var paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!isFinite(end)) return el.remove();
      function tick() {
        var left = end - Date.now();
        if (left <= 0) { vis.textContent = el.getAttribute("data-ended"); sr.textContent = vis.textContent; clearInterval(timer); return; }
        var p = parts(left), min = Math.floor(left / 60000);
        if (min !== lastMin) { lastMin = min; sr.textContent = spoken(p); }
        vis.textContent = paused ? spoken(p).replace("Ends in ", "") : (p.d ? p.d + "d " : "") + pad(p.h) + ":" + pad(p.m) + ":" + pad(p.s);
      }
      tick();
      var timer = setInterval(function () { if (!document.hidden) tick(); }, paused ? 60000 : 1000);
    });
    root.querySelectorAll("[data-festoon-copy]:not([data-ready])").forEach(function (btn) {
      btn.setAttribute("data-ready", "");
      btn.addEventListener("click", function () {
        var code = btn.getAttribute("data-festoon-copy");
        var status = btn.nextElementSibling;
        (navigator.clipboard ? navigator.clipboard.writeText(code) : Promise.reject()).then(function () {
          btn.textContent = btn.getAttribute("data-copied");
          if (status) status.textContent = btn.getAttribute("data-copied") + " " + code;
          setTimeout(function () { btn.textContent = code; }, 2000);
        }, function () {});
      });
    });
  }
  init(document);
  document.addEventListener("shopify:section:load", function (e) { init(e.target); });
})();

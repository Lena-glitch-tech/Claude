/* Glintfox landing page: one scroll = one year.
 * A string of lights is hung down the page as you scroll. The fox carries its end,
 * the sky and the falling particles blend from season to season, and each stop
 * scrubs a small demo. No dependencies. Respects prefers-reduced-motion. */
(() => {
  "use strict";
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const root = document.documentElement;

  // Static preview fallback: the app server fills these in.
  for (const a of $$('a[href*="%APP_STORE_URL%"]')) a.href = "https://apps.shopify.com/glintfox";
  const year = $("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------------- seasons ---------------- */
  const SEASONS = {
    winter: { bg: "#0b1640", accent: "#F6A729", bulbs: ["#ffe9a8", "#ffd23f", "#fff4d6", "#F6A729"], fx: ["snow", "spark"] },
    newyear: { bg: "#17134a", accent: "#ffd23f", bulbs: ["#ffd23f", "#c0c8ff", "#fff4d6", "#F6A729"], fx: ["confetti", "spark"] },
    valentine: { bg: "#3d0d31", accent: "#ff8db3", bulbs: ["#ff4d7d", "#ff9ebb", "#ffd1dc", "#ff2d55"], fx: ["heart"] },
    spring: { bg: "#0f3a30", accent: "#9be7a0", bulbs: ["#ffc2e0", "#c8f7c5", "#fff3b0", "#b8e1ff"], fx: ["petal"] },
    summer: { bg: "#06405c", accent: "#5ee6d6", bulbs: ["#5ee6d6", "#ffd23f", "#ff8a5c", "#ff5d8f"], fx: ["confetti", "spark"] },
    halloween: { bg: "#26100a", accent: "#ff9a3c", bulbs: ["#ff8a00", "#b06cff", "#ffcf5c", "#7dff6a"], fx: ["leaf", "bat"] },
    blackfriday: { bg: "#0b0b0f", accent: "#F6A729", bulbs: ["#F6A729", "#ffffff", "#ff3b3b", "#ffd23f"], fx: ["spark"] },
    christmas: { bg: "#08291c", accent: "#ffd23f", bulbs: ["#ff3b3b", "#3ddc84", "#ffd23f", "#5aa9ff"], fx: ["snow"] },
  };
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mixHex = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], t)).toString(16).padStart(2, "0")).join("");

  const sections = $$("main section[data-season]");
  let stops = []; // {y, s} document y of each section's centre
  function measureStops() {
    stops = sections.map((el) => {
      const r = el.getBoundingClientRect();
      return { y: r.top + scrollY + r.height / 2, s: el.dataset.season };
    });
  }
  /** Season blend at a document y: two seasons and the weight of the second. */
  function seasonAt(y) {
    if (y <= stops[0].y) return { a: stops[0].s, b: stops[0].s, t: 0 };
    for (let i = 0; i < stops.length - 1; i++) {
      const p = stops[i], q = stops[i + 1];
      if (y <= q.y) {
        const t = clamp((y - p.y) / (q.y - p.y));
        return { a: p.s, b: q.s, t: t * t * (3 - 2 * t) };
      }
    }
    const l = stops[stops.length - 1].s;
    return { a: l, b: l, t: 0 };
  }

  /* ---------------- garland ---------------- */
  const svg = $(".garland"), defs = $("defs", svg), wire = $(".wire", svg), rest = $(".wire-rest", svg), bulbsG = $(".bulbs", svg);
  const fox = $(".fox"), foxHome = $(".fox-home"), foxEnd = $(".fox-end");
  const PAW = { x: 0.74, y: 0.34 }; // where the raised paw is in fox-lights.webp
  const FOX_RATIO = 695 / 640;
  let total = 0, table = [], bulbs = [], lit = 0, W = 0, VH = 0, maxScroll = 1, start = null, end = null;

  function anchorFor(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width * PAW.x, y: r.top + scrollY + r.height * PAW.y, w: r.width };
  }

  function buildGarland() {
    W = root.clientWidth; VH = innerHeight;
    const docH = root.scrollHeight;
    maxScroll = Math.max(1, docH - VH);
    measureStops();
    svg.setAttribute("width", W); svg.setAttribute("height", docH);
    svg.style.height = docH + "px";
    start = anchorFor(foxHome);
    end = anchorFor(foxEnd);
    const narrow = W < 860;
    const pts = [start];
    // Phones: leave the hero text by the right edge first.
    if (narrow) pts.push({ x: W * 0.92, y: start.y + VH * 0.35 });
    let side = 1;
    for (const el of $$("main .stop, main .globe-scene")) {
      const r = el.getBoundingClientRect(), top = r.top + scrollY;
      if (el.classList.contains("wide") || el.classList.contains("globe-scene")) {
        // Full-width content: run down the edge instead of across the text.
        const prevX = pts[pts.length - 1].x, ex = prevX > W / 2 ? W * (narrow ? 0.97 : 0.965) : W * (narrow ? 0.03 : 0.035);
        pts.push({ x: ex, y: top + r.height * 0.1 });
        pts.push({ x: ex, y: top + r.height * 0.85 });
        continue;
      }
      const cardLeft = el.classList.contains("left");
      const x = narrow ? (side > 0 ? 0.9 : 0.1) : (cardLeft ? 0.8 : 0.2);
      if (!narrow) side = cardLeft ? -1 : 1;
      pts.push({ x: W * x, y: top + r.height / 2 });
      if (narrow) side = -side;
    }
    // Come down beside the final call to action, then into the fox's paw.
    const lastX = pts[pts.length - 1].x;
    pts.push({ x: narrow ? lastX : W * (lastX > W / 2 ? 0.92 : 0.08), y: end.y - Math.min(VH * 0.3, (end.y - pts[pts.length - 1].y) * 0.4) });
    pts.push(end);
    let d = `M${start.x.toFixed(1)} ${start.y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1], q = pts[i], k = (q.y - p.y) * 0.55;
      d += `C${p.x.toFixed(1)} ${(p.y + k).toFixed(1)} ${q.x.toFixed(1)} ${(q.y - k).toFixed(1)} ${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
    }
    wire.setAttribute("d", d); rest.setAttribute("d", d);
    total = wire.getTotalLength();
    wire.style.strokeDasharray = `${total} ${total}`;
    table = [];
    for (let l = 0; l <= total; l += 6) { const p = wire.getPointAtLength(l); table.push({ l, x: p.x, y: p.y }); }
    const last = wire.getPointAtLength(total); table.push({ l: total, x: last.x, y: last.y });

    // Bulbs, coloured by the season where they hang.
    bulbsG.textContent = ""; defs.textContent = ""; bulbs = []; lit = 0;
    const grads = new Map(), ns = "http://www.w3.org/2000/svg";
    const gradFor = (c) => {
      if (grads.has(c)) return grads.get(c);
      const id = "g" + grads.size, g = document.createElementNS(ns, "radialGradient");
      g.id = id;
      g.innerHTML = `<stop offset="0" stop-color="${c}" stop-opacity=".85"/><stop offset=".45" stop-color="${c}" stop-opacity=".28"/><stop offset="1" stop-color="${c}" stop-opacity="0"/>`;
      defs.appendChild(g); grads.set(c, id); return id;
    };
    const gap = narrow ? 54 : 66;
    let n = 0;
    for (let l = 40; l < total - 20; l += gap, n++) {
      const p = wire.getPointAtLength(l), s = seasonAt(p.y), pal = SEASONS[s.t < 0.5 ? s.a : s.b].bulbs, c = pal[n % pal.length];
      const g = document.createElementNS(ns, "g");
      g.setAttribute("class", "bulb");
      g.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      g.style.setProperty("--c", c);
      const rot = n % 2 ? 9 : -9;
      g.innerHTML = `<circle class="glow" cy="13" r="22" fill="url(#${gradFor(c)})"/><g class="pop" transform="rotate(${rot})"><rect class="cap" x="-3.5" y="-1" width="7" height="6" rx="1.5"/><path class="glass" d="M0 4C6.5 4 7.5 12.5 4.8 17.8 3.2 21.2-3.2 21.2-4.8 17.8-7.5 12.5-6.5 4 0 4Z"/></g>`;
      bulbsG.appendChild(g);
      bulbs.push({ l, el: g });
    }
    const st = document.createElement("style");
    st.textContent = ".bulb.on .glass{fill:var(--c)}";
    defs.appendChild(st);
    if (RM) { for (const b of bulbs) b.el.classList.add("on"); lit = bulbs.length; }
  }

  function pointAtY(y) {
    let lo = 0, hi = table.length - 1;
    if (y <= table[0].y) return table[0];
    if (y >= table[hi].y) return table[hi];
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (table[m].y < y) lo = m; else hi = m; }
    const a = table[lo], b = table[hi], t = (y - a.y) / (b.y - a.y || 1);
    return { l: lerp(a.l, b.l, t), x: lerp(a.x, b.x, t), y };
  }

  /* ---------------- scrubbed demos ---------------- */
  const STYLE_KEYS = ["flat", "doodle", "classic", "minimal", "kawaii", "watercolor", "retro", "pixel", "cartoon", "luxe", "papercut", "neon", "clay", "folk"];
  const STYLE_NAMES = ["Flat", "Doodle", "Classic", "Minimal", "Cute / Kawaii", "Watercolor", "Retro", "Pixel Art", "Funny / Cartoon", "Luxe", "Paper Cut", "Neon / Glow", "3D / Clay", "Folk / Scandinavian"];
  const MONTH_LIVE = ["New Year", "Valentine's Day", "St. Patrick's Day", "Easter", "Mother's Day", "Father's Day", "Summer", "Back to School", "Autumn", "Halloween", "Black Friday", "Christmas"];
  const ribbon = $(".ribbon"), styleName = $(".style-name");
  const months = $$(".months li"), calLabel = $(".cal-label");
  const ship = $(".ship"), shipText = $(".ship-text"), shipBulbs = $$(".ship-bulbs i");
  const chips = $$("[data-occasions] li");
  shipBulbs.forEach((b, i) => b.style.setProperty("--c", SEASONS.summer.bulbs[i % 4]));
  const scrub = {};
  for (const el of $$("[data-scrub]")) scrub[el.dataset.scrub] = el;
  /** 0 when the section's middle is 40% of a screen below the viewport middle, 1 when it is 40% above. */
  const progressOf = (el) => { const r = el.getBoundingClientRect(); return clamp(0.5 + (VH / 2 - (r.top + r.height / 2)) / (VH * 0.8)); };
  let last = {};
  function updateDemos() {
    if (scrub.styles) {
      const i = Math.min(STYLE_KEYS.length - 1, Math.floor(progressOf(scrub.styles) * STYLE_KEYS.length));
      if (last.style !== i) { last.style = i; ribbon.dataset.style = STYLE_KEYS[i]; styleName.textContent = STYLE_NAMES[i]; }
    }
    if (scrub.calendar) {
      const m = Math.min(11, Math.floor(progressOf(scrub.calendar) * 12));
      if (last.month !== m) {
        last.month = m;
        months.forEach((li, i) => { li.classList.toggle("past", i < m); li.classList.toggle("now", i === m); });
        calLabel.textContent = `${MONTH_LIVE[m]} is live`;
      }
    }
    if (scrub.shipping) {
      const on = Math.min(8, Math.floor(progressOf(scrub.shipping) * 1.1 * 8));
      if (last.ship !== on) {
        last.ship = on;
        shipBulbs.forEach((b, i) => b.classList.toggle("on", i < on));
        ship.classList.toggle("done", on === 8);
        shipText.innerHTML = on === 8 ? "You've unlocked <b>free shipping</b>!" : `You're <b>$${(50 * (1 - on / 8)).toFixed(2)}</b> away from free shipping`;
      }
    }
    if (chips.length) {
      const sec = chips[0].closest("section");
      const k = Math.round(progressOf(sec) * 1.1 * chips.length);
      if (last.chips !== k) { last.chips = k; chips.forEach((c, i) => c.classList.toggle("hot", i < k)); }
    }
  }

  /* ---------------- fox + garland per frame ---------------- */
  let flip = 1, prevY = scrollY, scrollVel = 0;
  const hint = $(".scroll-hint");
  const foxW = () => clamp(W * 0.085, 72, 128);
  function frame(now) {
    const y = scrollY;
    scrollVel = lerp(scrollVel, y - prevY, 0.25); prevY = y;
    const prog = clamp(y / maxScroll);

    // Season colour of the viewport middle.
    const s = seasonAt(y + VH * 0.5), A = SEASONS[s.a], B = SEASONS[s.b];
    root.style.setProperty("--bg", mixHex(A.bg, B.bg, s.t));
    root.style.setProperty("--accent", s.t < 0.5 ? A.accent : B.accent);
    mixNow = s;

    if (!RM && total) {
      const headY = lerp(start.y, end.y, prog);
      const h = pointAtY(headY);
      wire.style.strokeDashoffset = String(total - h.l);
      while (lit < bulbs.length && bulbs[lit].l <= h.l) bulbs[lit++].el.classList.add("on");
      while (lit > 0 && bulbs[lit - 1].l > h.l) bulbs[--lit].el.classList.remove("on");

      // Fox: big in the hero, small while travelling, big again at the end.
      const grow0 = clamp(y / (VH * 0.6)), grow1 = clamp((y - (maxScroll - VH * 0.7)) / (VH * 0.7));
      const ease = (t) => t * t * (3 - 2 * t);
      let w = lerp(start.w, foxW(), ease(grow0));
      w = lerp(w, end.w, ease(grow1));
      const target = grow1 > 0.5 || grow0 < 0.5 ? 1 : (h.x > W / 2 ? 1 : -1);
      flip = lerp(flip, target, 0.12);
      const ax = 0.5 + (PAW.x - 0.5) * flip;
      const sway = Math.sin(h.l / 55) * 5 * (1 - grow1) * grow0 + Math.sin(now / 700) * 1.5;
      const bob = Math.abs(Math.sin(h.l / 55)) * -6 * grow0 * (1 - grow1);
      const tilt = clamp(scrollVel * 0.4, -8, 8);
      fox.style.width = w.toFixed(1) + "px";
      fox.style.transform = `translate(${(h.x - w * ax).toFixed(1)}px,${(h.y - y - w * FOX_RATIO * PAW.y + bob).toFixed(1)}px) rotate(${(sway + tilt).toFixed(2)}deg)`;
      fox.style.transformOrigin = `${ax * 100}% ${PAW.y * 100}%`;
      fox.style.setProperty("--flip", flip.toFixed(3));
    }
    if (hint) hint.style.opacity = String(clamp(1 - y / (VH * 0.25)));
    updateDemos();
    if (!RM) drawFx(now);
    requestAnimationFrame(frame);
  }

  /* ---------------- particles ---------------- */
  const cv = $(".fx"), cx = cv.getContext("2d");
  let parts = [], mixNow = { a: "winter", b: "winter", t: 0 }, dpr = 1, lastT = 0;
  function seed() {
    if (RM || parts.length) return;
    for (let i = 0; i < 40; i++) parts.push(spawn(i % 3 ? "snow" : "spark", "winter", false));
  }
  function sizeCanvas() {
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  function spawn(kind, season, top) {
    const pal = SEASONS[season].bulbs, w = innerWidth, h = innerHeight;
    const p = { kind, x: rnd(0, w), y: top ? rnd(-40, -10) : rnd(0, h), r: rnd(0, 6.28), vr: rnd(-0.02, 0.02), ph: rnd(0, 6.28), life: 0, c: pal[(Math.random() * pal.length) | 0] };
    switch (kind) {
      case "snow": Object.assign(p, { s: rnd(1.2, 3.4), vx: rnd(-0.2, 0.2), vy: rnd(0.35, 1.1), c: "#fff" }); break;
      case "spark": Object.assign(p, { s: rnd(3, 7), vx: rnd(-0.1, 0.1), vy: rnd(0.1, 0.4), c: Math.random() < 0.7 ? "#F6A729" : "#fff4d6" }); break;
      case "confetti": Object.assign(p, { s: rnd(4, 8), vx: rnd(-0.4, 0.4), vy: rnd(0.6, 1.4), vr: rnd(-0.12, 0.12) }); break;
      case "heart": Object.assign(p, { s: rnd(6, 12), vx: rnd(-0.2, 0.2), vy: rnd(0.4, 0.9), c: ["#ff4d7d", "#ff9ebb", "#ff2d55"][(Math.random() * 3) | 0] }); break;
      case "petal": Object.assign(p, { s: rnd(5, 9), vx: rnd(0.1, 0.6), vy: rnd(0.4, 0.9), vr: rnd(-0.04, 0.04), c: ["#ffc2e0", "#ffffff", "#ffd6ea"][(Math.random() * 3) | 0] }); break;
      case "leaf": Object.assign(p, { s: rnd(7, 12), vx: rnd(-0.5, 0.5), vy: rnd(0.6, 1.2), vr: rnd(-0.05, 0.05), c: ["#ff8a00", "#d9480f", "#f2a541", "#a63d0f"][(Math.random() * 4) | 0] }); break;
      case "bat": Object.assign(p, { s: rnd(10, 16), vx: rnd(1, 2) * (Math.random() < 0.5 ? -1 : 1), vy: rnd(-0.2, 0.2), c: "#140814", x: top ? (Math.random() < 0.5 ? -30 : w + 30) : rnd(0, w), y: rnd(h * 0.05, h * 0.6) }); break;
    }
    return p;
  }
  function drawShape(p, t) {
    const s = p.s;
    cx.fillStyle = p.c;
    switch (p.kind) {
      case "snow": cx.globalAlpha = 0.85; cx.beginPath(); cx.arc(0, 0, s, 0, 6.283); cx.fill(); break;
      case "spark": {
        const k = 0.6 + 0.4 * Math.sin(t / 300 + p.ph); cx.globalAlpha = k; cx.scale(k, k);
        cx.beginPath(); cx.moveTo(0, -s); cx.quadraticCurveTo(s * 0.1, -s * 0.1, s, 0); cx.quadraticCurveTo(s * 0.1, s * 0.1, 0, s);
        cx.quadraticCurveTo(-s * 0.1, s * 0.1, -s, 0); cx.quadraticCurveTo(-s * 0.1, -s * 0.1, 0, -s); cx.fill(); break;
      }
      case "confetti": cx.scale(1, Math.cos(t / 200 + p.ph)); cx.fillRect(-s / 2, -s / 4, s, s / 2); break;
      case "heart": cx.globalAlpha = 0.9; cx.beginPath(); cx.moveTo(0, s * 0.35); cx.bezierCurveTo(-s, -s * 0.3, -s * 0.45, -s, 0, -s * 0.45); cx.bezierCurveTo(s * 0.45, -s, s, -s * 0.3, 0, s * 0.35); cx.fill(); break;
      case "petal": cx.globalAlpha = 0.9; cx.beginPath(); cx.ellipse(0, 0, s, s * 0.5, 0, 0, 6.283); cx.fill(); break;
      case "leaf": cx.beginPath(); cx.moveTo(0, -s); cx.quadraticCurveTo(s * 0.8, 0, 0, s); cx.quadraticCurveTo(-s * 0.8, 0, 0, -s); cx.fill();
        cx.strokeStyle = "rgba(0,0,0,.25)"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(0, -s); cx.lineTo(0, s); cx.stroke(); break;
      case "bat": {
        const f = Math.sin(t / 90 + p.ph); cx.scale(p.vx < 0 ? -1 : 1, 1);
        cx.beginPath(); cx.moveTo(0, 0);
        cx.quadraticCurveTo(-s * 0.5, -s * 0.6 * f - 2, -s, -s * 0.2 * f); cx.quadraticCurveTo(-s * 0.7, s * 0.05, -s * 0.45, s * 0.15); cx.quadraticCurveTo(-s * 0.2, 0, 0, s * 0.3);
        cx.quadraticCurveTo(s * 0.2, 0, s * 0.45, s * 0.15); cx.quadraticCurveTo(s * 0.7, s * 0.05, s, -s * 0.2 * f); cx.quadraticCurveTo(s * 0.5, -s * 0.6 * f - 2, 0, 0); cx.fill(); break;
      }
    }
  }
  function drawFx(t) {
    const dt = Math.min(3, (t - (lastT || t)) / 16.7); lastT = t;
    const w = innerWidth, h = innerHeight, cap = Math.min(140, Math.round((w * h) / 9000));
    // Spawn for both seasons in the blend, weighted.
    for (const [season, wgt] of [[mixNow.a, 1 - mixNow.t], [mixNow.b, mixNow.t]]) {
      if (wgt <= 0.02) continue;
      const kinds = SEASONS[season].fx;
      for (const k of kinds) {
        const rate = (k === "bat" ? 0.015 : k === "spark" ? 0.2 : 0.6) * wgt * dt;
        if (parts.length < cap && Math.random() < rate) {
          const p = spawn(k, season, true);
          if (scrollVel > 2 && k !== "bat") p.y = h + rnd(10, 40); // scrolling down pushes particles up: feed from below
          parts.push(p);
        }
      }
    }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.clearRect(0, 0, w, h);
    const par = clamp(-scrollVel * 0.35, -14, 14);
    const keep = [];
    for (const p of parts) {
      p.life += dt;
      p.x += (p.vx + Math.sin(t / 900 + p.ph) * 0.3) * dt;
      p.y += p.vy * dt + par * (p.kind === "bat" ? 0.3 : 1);
      p.r += p.vr * dt;
      const out = p.y > h + 40 || p.y < -80 || p.x < -60 || p.x > w + 60;
      const inSeason = SEASONS[mixNow.a].fx.includes(p.kind) || SEASONS[mixNow.b].fx.includes(p.kind);
      if (out || (!inSeason && Math.random() < 0.02)) continue;
      keep.push(p);
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); drawShape(p, t); cx.restore();
    }
    cx.globalAlpha = 1;
    parts = keep;
  }

  /* ---------------- reveal + counters ---------------- */
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) {
      e.target.classList.add("in"); io.unobserve(e.target);
      $$("[data-count]", e.target).forEach((b) => {
        const n = +b.dataset.count; if (RM || !n) return;
        const t0 = performance.now();
        const step = (t) => { const k = clamp((t - t0) / 1100); b.textContent = String(Math.round(n * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
        requestAnimationFrame(step);
      });
    }
  }, { threshold: 0.18 });
  $$(".reveal").forEach((el) => io.observe(el));
  $$(".chips li").forEach((li, i) => (li.style.transitionDelay = `${i * 25}ms`));

  /* ---------------- boot ---------------- */
  function rebuild() {
    sizeCanvas();
    buildGarland();
    if (RM) {
      // Still picture: the fox stays in the hero and every bulb is lit.
      wire.style.strokeDashoffset = "0";
      Object.assign(fox.style, { position: "absolute", width: start.w + "px", transform: `translate(${start.x - start.w * PAW.x}px,${start.y - start.w * FOX_RATIO * PAW.y}px)` });
    }
  }
  let rt = 0;
  const later = () => { clearTimeout(rt); rt = setTimeout(rebuild, 120); };
  addEventListener("resize", later);
  addEventListener("gf:layout", later); // fun.js pins sections, which changes the page height
  new ResizeObserver(later).observe(document.body);
  document.fonts?.ready.then(later);
  addEventListener("load", later);
  rebuild();
  seed();
  requestAnimationFrame(frame);
})();

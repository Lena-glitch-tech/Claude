/* Glintfox landing page, round 2: the toys.
 * Intro bulb, headline reveals, bunting, ticker, draggable style strip, the box of
 * decorations, the snow globe that lands on the store, and a sparkle cursor.
 * GSAP (Standard "no charge" licence) is vendored in /site/vendor. */
(() => {
  "use strict";
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const intro = $(".intro");
  const g = window.gsap;
  if (!g || !window.ScrollTrigger) { intro?.classList.add("gone"); return; }
  const { ScrollTrigger, Draggable, InertiaPlugin, SplitText } = window;
  g.registerPlugin(ScrollTrigger, Draggable, InertiaPlugin, SplitText);
  const rnd = g.utils.random;
  const PALETTE = ["#F7800D", "#F6A729", "#FCEBCA", "#e63950", "#3ddc84", "#5aa9ff"];
  // site.js redraws the string of lights whenever pinning changes the page height.
  ScrollTrigger.addEventListener("refresh", () => dispatchEvent(new Event("gf:layout")));

  /* ---------- intro: a bulb switches on and its light opens the page ---------- */
  function heroIn() {
    if (RM) return;
    const h1 = $(".hero h1");
    if (h1) {
      const split = SplitText.create(h1, { type: "lines", mask: "lines", linesClass: "split-line" });
      g.from(split.lines, { yPercent: 115, duration: 0.9, stagger: 0.1, ease: "expo.out", onComplete: () => split.revert() });
    }
    g.from(".hero .kicker, .hero .lead, .hero .ctas, .hero .fine", { y: 26, opacity: 0, duration: 0.7, stagger: 0.08, delay: 0.15, ease: "power3.out" });
    g.fromTo(".brand img", { scale: 0.5, rotation: -12 }, { scale: 1, rotation: 0, duration: 0.8, ease: "back.out(3)", delay: 0.2 });
    g.from(".fox", { opacity: 0, duration: 0.6, delay: 0.3 });
  }
  if (RM || !intro) {
    intro?.classList.add("gone");
  } else {
    const cover = Math.hypot(innerWidth, innerHeight) / 12;
    g.timeline({ onComplete: () => intro.classList.add("gone") })
      .to(".intro-glass", { fill: "#ffd23f", duration: 0.2, delay: 0.3, ease: "power1.in" })
      .to(".intro-halo", { opacity: 1, duration: 0.2 }, "<")
      .to(".intro-bulb", { scale: 1.18, duration: 0.14, yoyo: true, repeat: 1, ease: "power2.out" }, "<")
      .to(".intro-light", { scale: cover, duration: 0.75, ease: "power3.in" }, "+=0.08")
      .to(intro, { opacity: 0, duration: 0.35 }, "-=0.12")
      .add(heroIn, "-=0.4");
  }

  /* ---------- headings rise letter by letter ---------- */
  if (!RM) {
    document.fonts.ready.then(() => {
      for (const h of $$("h2[data-split]")) {
        const split = SplitText.create(h, { type: "lines,words,chars", mask: "lines", linesClass: "split-line" });
        g.from(split.chars, {
          yPercent: 110, opacity: 0, duration: 0.9, stagger: 0.018, ease: "expo.out",
          scrollTrigger: { trigger: h, start: "top 85%", once: true },
          onComplete: () => split.revert(),
        });
      }
    });
  }

  /* ---------- bunting unfolds as you scroll past the hero ---------- */
  const bunt = $(".bunting svg");
  let buntTween;
  function buildBunting() {
    const W = bunt.clientWidth || innerWidth, sag = 56, top = 8;
    const y = (t) => (1 - t) * (1 - t) * top + 2 * (1 - t) * t * (top + sag * 2) + t * t * top;
    let html = `<path d="M0 ${top}Q${W / 2} ${top + sag * 2} ${W} ${top}" fill="none" stroke="#7a5634" stroke-width="2.5"/>`;
    const n = Math.max(8, Math.round(W / 46));
    for (let i = 1; i < n; i++) {
      const t = i / n, x = W * t, yy = y(t), c = PALETTE[i % PALETTE.length];
      html += `<path class="flag" d="M${(x - 15).toFixed(1)} ${yy.toFixed(1)}L${(x + 15).toFixed(1)} ${yy.toFixed(1)}L${x.toFixed(1)} ${(yy + 36).toFixed(1)}Z" fill="${c}"/>`;
    }
    bunt.innerHTML = html;
    buntTween?.scrollTrigger?.kill(); buntTween?.kill();
    if (RM) return;
    buntTween = g.from($$(".flag", bunt), {
      scaleY: 0, rotation: (i) => (i % 2 ? 25 : -25), transformOrigin: "50% 0%", stagger: { each: 0.03, from: "center" }, ease: "back.out(2.5)",
      scrollTrigger: { trigger: ".bunting", start: "top 92%", end: "top 35%", scrub: 0.8 },
    });
  }
  if (bunt) buildBunting();

  /* ---------- ticker speeds up with the scroll ---------- */
  const track = $(".ticker-track");
  if (track && !RM) {
    const loop = g.to(track, { xPercent: -50, ease: "none", duration: 40, repeat: -1 });
    ScrollTrigger.create({
      onUpdate: (self) => {
        const v = self.getVelocity();
        g.to(loop, { timeScale: (v < 0 ? -1 : 1) * Math.min(7, 1 + Math.abs(v) / 250), duration: 0.15, overwrite: true });
        g.to(loop, { timeScale: v < 0 ? -1 : 1, duration: 1.2, delay: 0.2, overwrite: false });
      },
    });
  }

  /* ---------- style strip: drag sideways with a throw, cards lean with speed ---------- */
  const strip = $(".strip");
  if (strip) {
    const cards = $$(".style-card .mock", strip);
    const lean = cards.map((c) => g.quickTo(c, "skewX", { duration: 0.4, ease: "power3" }));
    let lastX = strip.scrollLeft, lastT = performance.now();
    strip.addEventListener("scroll", () => {
      const now = performance.now(), v = (strip.scrollLeft - lastX) / Math.max(1, now - lastT);
      lastX = strip.scrollLeft; lastT = now;
      if (!RM) lean.forEach((q) => q(g.utils.clamp(-10, 10, -v * 6)));
      clearTimeout(strip._t); strip._t = setTimeout(() => lean.forEach((q) => q(0)), 120);
    }, { passive: true });
    // Mouse drag (touch scrolls natively).
    let down = null;
    strip.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button) return;
      g.killTweensOf(strip);
      down = { x: e.clientX, s: strip.scrollLeft, t: performance.now(), v: 0, lx: e.clientX };
      strip.classList.add("dragging");
    });
    addEventListener("pointermove", (e) => {
      if (!down) return;
      const now = performance.now();
      down.v = (e.clientX - down.lx) / Math.max(1, now - down.t); down.lx = e.clientX; down.t = now;
      strip.scrollLeft = down.s - (e.clientX - down.x);
    });
    addEventListener("pointerup", () => {
      if (!down) return;
      const v = down.v; down = null;
      strip.classList.remove("dragging");
      if (!RM && Math.abs(v) > 0.05) g.to(strip, { scrollLeft: strip.scrollLeft - v * 500, duration: 1, ease: "power3.out" });
    });
    for (const b of $$(".strip-nav .round")) {
      b.addEventListener("click", () => {
        const step = (cards[0]?.parentElement.offsetWidth || 260) + 18;
        g.to(strip, { scrollLeft: strip.scrollLeft + Number(b.dataset.dir) * step * 2, duration: RM ? 0 : 0.7, ease: "power3.inOut" });
      });
    }
    strip.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); strip.scrollBy({ left: e.key === "ArrowRight" ? 280 : -280, behavior: RM ? "auto" : "smooth" }); }
    });
  }

  /* ---------- the box of decorations ---------- */
  const ART = {
    bauble: (c = "#e63950") => `<svg viewBox="0 0 60 60"><path d="M30 4v6" stroke="#7a5634" stroke-width="2"/><rect x="24" y="8" width="12" height="7" rx="2" fill="#e6c068"/><circle cx="30" cy="35" r="20" fill="${c}"/><path d="M12 32q18 8 36 0" stroke="#fff" stroke-opacity=".5" stroke-width="3" fill="none"/><circle cx="23" cy="27" r="5" fill="#fff" opacity=".45"/></svg>`,
    pumpkin: () => `<svg viewBox="0 0 60 60"><path d="M30 14q2-8 8-10" stroke="#3f6b21" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="20" cy="36" rx="12" ry="17" fill="#e8730c"/><ellipse cx="40" cy="36" rx="12" ry="17" fill="#e8730c"/><ellipse cx="30" cy="36" rx="12" ry="18" fill="#ff8a1c"/><path d="M23 33l4-4 3 4zM33 33l4-4 3 4zM22 42q8 6 16 0l-3 2-2-2-3 3-3-3-2 2z" fill="#3a1d05"/></svg>`,
    heart: () => `<svg viewBox="0 0 60 60"><path d="M30 52C8 38 4 26 10 17c6-8 16-6 20 2 4-8 14-10 20-2 6 9 2 21-20 35z" fill="#ff4d7d"/><path d="M16 22q3-5 8-4" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
    gift: () => `<svg viewBox="0 0 60 60"><rect x="8" y="24" width="44" height="30" rx="3" fill="#1f8a5b"/><rect x="5" y="16" width="50" height="11" rx="3" fill="#27a36c"/><rect x="26" y="16" width="8" height="38" fill="#ffd23f"/><path d="M30 16c-8-10-18-6-12 0zM30 16c8-10 18-6 12 0z" fill="#ffd23f"/></svg>`,
    star: () => `<svg viewBox="0 0 60 60"><path d="M30 4l7.6 16.4L56 22.6 42.5 35l3.5 18L30 44.2 14 53l3.5-18L4 22.6l18.4-2.2z" fill="#F6A729" stroke="#fff6c8" stroke-width="2" stroke-linejoin="round"/></svg>`,
    snowflake: () => `<svg viewBox="0 0 60 60"><g stroke="#e8f4ff" stroke-width="4" stroke-linecap="round"><path d="M30 6v48M9 18l42 24M9 42l42-24"/><path d="M30 14l-6-6M30 14l6-6M30 46l-6 6M30 46l6 6" stroke-width="3"/></g></svg>`,
    egg: () => `<svg viewBox="0 0 60 60"><path d="M30 5C17 5 10 25 10 36a20 20 0 0040 0C50 25 43 5 30 5z" fill="#b8e1ff"/><path d="M11 32q10-6 19 0t19 0" stroke="#ff9ebb" stroke-width="5" fill="none"/><path d="M12 44q9 5 18 0t18 0" stroke="#fff3b0" stroke-width="4" fill="none"/></svg>`,
    shamrock: () => `<svg viewBox="0 0 60 60"><path d="M30 34q2 12 10 20" stroke="#1f7a3d" stroke-width="4" fill="none" stroke-linecap="round"/><g fill="#2fb35a"><path d="M30 30C20 30 14 22 18 16s12-2 12 6c0-8 8-12 12-6s-2 14-12 14z"/><path d="M30 32c-6 8-16 8-18 2s4-10 10-8c-6-4-4-12 2-12z" transform="rotate(-20 30 32)"/><path d="M30 32c6 8 16 8 18 2s-4-10-10-8c6-4 4-12-2-12z" transform="rotate(20 30 32)"/></g></svg>`,
    bat: () => `<svg viewBox="0 0 60 60"><path d="M30 24c-3-6-8-4-8-4s-6-8-18-4c6 2 6 8 4 12 4-2 8 0 9 4 2-3 6-3 8 0 1-2 3-3 5-3s4 1 5 3c2-3 6-3 8 0 1-4 5-6 9-4-2-4-2-10 4-12-12-4-18 4-18 4s-5-2-8 4z" fill="#2b1236"/><circle cx="27" cy="25" r="1.6" fill="#ffcf5c"/><circle cx="33" cy="25" r="1.6" fill="#ffcf5c"/></svg>`,
  };
  const play = $(".play");
  if (play) {
    const store = $(".play-store", play), lid = $(".box-lid", play), count = $(".play-count", play);
    const toys = $$(".toy", play);
    for (const t of toys) t.innerHTML = ART[t.dataset.kind](getComputedStyle(t).getPropertyValue("--t").trim() || undefined);
    const placed = new Set();
    const say = () => {
      const n = placed.size;
      count.textContent = n === 0 ? "Drop decorations on the store." : n < 3 ? `${n} decoration${n > 1 ? "s" : ""} on your store.` : `${n} on your store. Looking festive!`;
    };
    const spot = () => {
      const w = play.clientWidth, h = play.clientHeight, sw = store.offsetWidth, half = w / 2 - 36;
      for (let k = 0; k < 30; k++) {
        const x = rnd(-half, half), y = rnd(-h * 0.86, -30);
        const overStore = Math.abs(x) < sw / 2 + 30 && -y > h * 0.9 - (store.offsetTop + store.offsetHeight) - 20;
        const overBox = Math.abs(x) < 95 && y > -150;
        if (!overStore && !overBox) return { x, y };
      }
      return { x: rnd(-half, half), y: -h * 0.3 };
    };
    const tip = (first) => {
      placed.clear(); say();
      const tl = g.timeline();
      if (!first) tl.to(toys, { x: 0, y: 0, rotation: 0, scale: 0.3, duration: RM ? 0 : 0.35, ease: "power2.in" });
      tl.fromTo(lid, { rotation: -24 }, { rotation: -70, duration: RM ? 0 : 0.25, ease: "back.out(3)" })
        .to(lid, { rotation: -24, duration: RM ? 0 : 0.5, ease: "bounce.out" }, RM ? ">" : ">0.9");
      // Fly each toy out on its own arc.
      toys.forEach((t, i) => {
        const p = spot();
        t.classList.remove("placed");
        if (RM) { g.set(t, { x: p.x, y: p.y, rotation: rnd(-25, 25), scale: 1 }); return; }
        g.to(t, {
          keyframes: [
            { x: 0, y: 0, scale: 0.3, rotation: 0, duration: 0 },
            { x: p.x * 0.5, y: Math.min(p.y, -120) * 1.15, scale: 1.1, rotation: rnd(-180, 180), duration: 0.45, ease: "power2.out" },
            { x: p.x, y: p.y, scale: 1, rotation: rnd(-30, 30), duration: 0.5, ease: "bounce.out" },
          ],
          delay: (first ? 0.15 : 0.5) + i * 0.06,
        });
      });
    };
    const check = (t) => {
      const on = Draggable.hitTest(t, store, "40%");
      const was = placed.has(t);
      if (on) placed.add(t); else placed.delete(t);
      t.classList.toggle("placed", on);
      store.classList.remove("hot");
      if (on && !was && !RM) g.fromTo(t, { scale: 1.35 }, { scale: 1, duration: 0.7, ease: "elastic.out(1,.35)" });
      say();
    };
    for (const t of toys) {
      Draggable.create(t, {
        type: "x,y", bounds: play, inertia: !RM, zIndexBoost: true,
        onPress() { g.to(t, { scale: 1.15, rotation: 0, duration: 0.2 }); },
        onDrag() { store.classList.toggle("hot", Draggable.hitTest(t, store, "40%")); },
        onRelease() { g.to(t, { scale: 1, duration: 0.3 }); if (!this.tween) check(t); },
        onThrowComplete() { check(t); },
      });
    }
    ScrollTrigger.create({ trigger: play, start: "top 70%", once: true, onEnter: () => tip(true) });
    $(".shuffle", play)?.addEventListener("click", () => tip(false));
  }

  /* ---------- the snow globe lands and the store dresses up ---------- */
  const scene = $(".globe-scene");
  if (scene) {
    const gar = $(".bm-garland", scene), path = gar?.querySelector("path");
    if (path) {
      const L = path.getTotalLength(), cols = ["#ff3b3b", "#3ddc84", "#ffd23f", "#5aa9ff"];
      for (let i = 0; i < 12; i++) {
        const p = path.getPointAtLength((L * (i + 0.5)) / 12), c = document.createElementNS("http://www.w3.org/2000/svg", "ellipse");
        c.setAttribute("class", "gb"); c.setAttribute("cx", p.x); c.setAttribute("cy", p.y + 4); c.setAttribute("rx", 4); c.setAttribute("ry", 5); c.setAttribute("fill", cols[i % 4]);
        gar.appendChild(c);
      }
    }
    if (!RM) {
      const globe = $(".globe", scene);
      g.timeline({ scrollTrigger: { trigger: scene, start: "top top", end: "+=170%", scrub: 0.8, pin: true, anticipatePin: 1 } })
        .fromTo(globe, { y: () => -(globe.parentNode.getBoundingClientRect().top - scene.getBoundingClientRect().top + 170), rotation: -50, scale: 0.55 }, { y: 0, rotation: 330, scale: 1.1, duration: 1, ease: "power1.in" })
        .to(globe, { opacity: 1, duration: 0.12 }, 0)
        .to(globe, { y: 40, scaleY: 0.85, scaleX: 1.2, duration: 0.12, ease: "power2.out" })
        .to(globe, { scale: 2.2, opacity: 0, duration: 0.25, ease: "power2.out" })
        .to(".bm-ribbon", { clipPath: "inset(0 0 0% 0)", duration: 0.2 }, "<")
        .to(".bm-garland .gb", { opacity: 1, stagger: 0.03, duration: 0.15 }, "<0.05")
        .to(".bm-corner.l", { scale: 1, duration: 0.25, ease: "back.out(2.5)" }, "<0.1")
        .to(".bm-corner.r", { scaleX: -1, scaleY: 1, duration: 0.25, ease: "back.out(2.5)" }, "<")
        .to(".bm-badge", { scale: 1, stagger: 0.08, duration: 0.2, ease: "back.out(3)" }, "<0.1")
        .to(".bm-snow", { opacity: 1, duration: 0.3 }, "<")
        .to({}, { duration: 0.35 });
    }
  }

  /* ---------- sparkle cursor ---------- */
  const trail = $(".trail");
  if (trail && !RM && matchMedia("(pointer: fine)").matches) {
    let last = 0;
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      const now = performance.now();
      if (now - last < 32) return;
      last = now;
      const s = document.createElement("i");
      trail.appendChild(s);
      g.set(s, { x: e.clientX, y: e.clientY, scale: rnd(0.35, 0.9), rotation: rnd(0, 90), backgroundColor: PALETTE[(Math.random() * 3) | 0] });
      g.to(s, { y: `+=${rnd(18, 48)}`, x: `+=${rnd(-18, 18)}`, rotation: "+=120", scale: 0, opacity: 0, duration: rnd(0.6, 1), ease: "power1.out", onComplete: () => s.remove() });
      if (trail.childElementCount > 36) trail.firstElementChild.remove();
    }, { passive: true });
  }

  let rw = innerWidth;
  addEventListener("resize", () => { if (Math.abs(innerWidth - rw) > 40 && bunt) { rw = innerWidth; buildBunting(); } });
})();

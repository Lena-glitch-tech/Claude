/**
 * glintfox-boost.js: store-wide boosters, loaded only when one is on.
 *
 * Everything here is optional sugar on top of the decorations, so it follows
 * the same rules: no layout shift (fixed layer), never covers sticky
 * add-to-cart bars, keyboard and screen-reader friendly, motion stops on
 * pause / reduced motion, and nothing moves for more than 5 seconds without
 * the shopper choosing it (WCAG 2.2.2). Text is always set with textContent.
 */
import { adventToday, anyBoostShown, applySouth, cutoffStatus, deadlineFor, parseBoost, readableOn, SOUTHERN_COUNTRIES, type Boosters, type Pack, type SouthPatch } from "@glintfox/core";
import { collectSafeBoxes, intersects, isOverlayOpen } from "./safezones";
import { onPageScroll } from "./scroller";
import { stat, STAT_KEYS, type StatKey } from "./stat";

export interface BoostOpts {
  raw: unknown;
  tz: string;
  country: string;
  lang?: string;
  /** Shopper-language strings from the theme extension (merged over EN). */
  ui: Record<string, string>;
  /** The live pack's palette; festive defaults without one. */
  palette?: string[];
  /** False while paused, under reduced motion or "never animate". */
  animate(): boolean;
  storage: Storage | null;
  now(): number;
  /** Shopify.routes.root ("/" or "/fr/"). */
  root: string;
}

export const EN: Record<string, string> = {
  fsAway: "{amount} away from free shipping",
  fsDone: "You've unlocked free shipping!",
  fsFrom: "Free shipping on orders over {amount}",
  fsGift: "{amount} away from {gift}",
  fsGiftDone: "You've unlocked {gift}!",
  catchLabel: "A gift is falling. Catch it for a surprise",
  catchFound: "You caught a gift!",
  catchCode: "Your code: {code}",
  adventTitle: "Advent calendar",
  adventDay: "Day {day}",
  adventLocked: "Opens on {date}",
  adventPast: "This day's code has ended",
  close: "Close",
  deadline: "Order by {date} to get it in time",
  cutoff: "Order within {time} to ship today",
  cutoffTomorrow: "Order now and it ships tomorrow",
  cutoffNext: "Order now and it ships on {day}",
  copy: "Copy discount code {code}",
  copied: "Copied!",
  copiedSr: "Discount code {code} copied",
  shop: "Shop now",
  dismiss: "Dismiss",
};

const CSS = `
.gf-dock{position:fixed;right:12px;bottom:12px;z-index:1000;display:flex;flex-direction:column-reverse;align-items:flex-end;gap:8px;pointer-events:none;font-family:inherit;max-width:calc(100vw - 24px)}
.gf-dock>*{pointer-events:auto}
@media (max-width:749px){.gf-dock{bottom:64px}}
.gf-pill{position:relative;display:flex;align-items:center;gap:8px;flex-wrap:wrap;max-width:340px;padding:8px 14px;border-radius:16px;font-size:13px;line-height:1.3;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,.18);border:0;text-align:left}
.gf-pill.gf-dx{padding-right:34px}
button.gf-pill{cursor:pointer;font:inherit;font-size:13px;font-weight:600}
.gf-pill .gf-x{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:24px;height:24px;border:0;background:transparent;color:inherit;font-size:17px;line-height:1;cursor:pointer}
.gf-bulbs{display:flex;gap:5px}
.gf-bulbs i{width:9px;height:12px;border-radius:50% 50% 45% 45%;background:rgba(255,255,255,.35);box-shadow:inset 0 0 0 1px rgba(0,0,0,.15);transition:background .4s,box-shadow .4s}
.gf-bulbs i.gf-on{background:var(--gf-lit);box-shadow:0 0 6px 1px var(--gf-lit)}
.gf-anim .gf-done .gf-bulbs i{animation:gf-blink 1.2s ease-in-out 3 alternate}
.gf-anim .gf-done .gf-bulbs i:nth-child(2n){animation-delay:.6s}
@keyframes gf-blink{to{opacity:.45}}
.gf-codebtn{border:1.5px dashed currentColor;background:transparent;color:inherit;border-radius:6px;padding:2px 8px;font:inherit;font-weight:700;letter-spacing:.04em;cursor:pointer}
.gf-gift{position:fixed;left:0;top:0;z-index:1001;width:52px;height:52px;padding:0;border:0;background:transparent;cursor:pointer;filter:drop-shadow(0 4px 8px rgba(0,0,0,.25))}
.gf-gift svg{width:100%;height:100%;display:block}
.gf-adv{max-width:min(560px,calc(100vw - 24px));width:100%;padding:0;border:0;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.35);color:#111;background:#fff;font-family:inherit}
.gf-adv::backdrop{background:rgba(0,0,0,.45)}
.gf-adv[open]:not([data-native]){position:fixed;inset:50% auto auto 50%;transform:translate(-50%,-50%);z-index:1002}
.gf-adv>div{padding:20px;border-top:6px solid var(--gf-p)}
.gf-adv h2{margin:0 36px 14px 0;font-size:20px;line-height:1.2}
.gf-adv .gf-x{position:absolute;right:12px;top:16px;width:32px;height:32px;border:0;background:transparent;font-size:22px;cursor:pointer;color:#111}
.gf-adv ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(56px,1fr));gap:8px}
.gf-adv ol button{width:100%;aspect-ratio:1;border-radius:10px;border:2px solid var(--gf-p);background:var(--gf-p);color:var(--gf-pf);font:inherit;font-size:18px;font-weight:700;cursor:pointer}
.gf-adv ol button[aria-disabled=true]{opacity:.35;cursor:not-allowed}
.gf-adv ol button.gf-open{background:transparent;color:#111}
.gf-adv ol button.gf-today{outline:3px solid var(--gf-a);outline-offset:2px}
.gf-adv [role=status]{margin-top:14px;min-height:1px;font-size:15px;line-height:1.4}
.gf-adv [role=status] p{margin:0 0 8px}
.gf-adv [role=status] a{color:inherit}
.gf-adv .gf-art{display:block;max-width:100%;max-height:240px;margin:0 auto 10px;border-radius:10px;object-fit:contain}
.gf-adv .gf-prod{display:flex;gap:12px;align-items:center;margin-top:10px;padding:8px;border:1px solid rgba(0,0,0,.15);border-radius:10px;text-decoration:none;font-weight:600}
.gf-adv .gf-prod img{width:64px;height:64px;flex:none;border-radius:8px;object-fit:cover}
.gf-dock :focus-visible,.gf-gift:focus-visible,.gf-adv :focus-visible{outline:2px solid #005bd3;outline-offset:2px}
.gf-hide{opacity:0!important;visibility:hidden}
`;

const GIFT = (a: string, b: string) =>
  `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="18" width="36" height="26" rx="3" fill="${a}"/><rect x="3" y="12" width="42" height="9" rx="2" fill="${a}" stroke="rgba(0,0,0,.15)"/><rect x="21" y="12" width="6" height="32" fill="${b}"/><path d="M24 12c-3-7-11-8-11-3 0 3 6 3 11 3zm0 0c3-7 11-8 11-3 0 3-6 3-11 3z" fill="none" stroke="${b}" stroke-width="3"/></svg>`;

interface ShopifyConsent {
  customerPrivacy?: { analyticsProcessingAllowed?(): boolean };
  loadFeatures?(f: { name: string; version: string }[], cb: (err?: unknown) => void): void;
}

/** The pack as a shopper in `country` should see it (southern seasons). */
export const southFor = (pack: Pack, patch: SouthPatch | undefined, country: string): Pack =>
  (SOUTHERN_COUNTRIES as readonly string[]).includes(country) ? applySouth(pack, patch) : pack;

/** localStorage key holding "<test id>:<group>" for the impact test (read by the Glintfox web pixel). */
export const AB_KEY = "glintfox_ab";

/** Shopify's consent API: may this shopper take part in an analytics test? Unknown means no. */
function analyticsAllowed(): Promise<boolean> {
  const S = (window as unknown as { Shopify?: ShopifyConsent }).Shopify;
  const ok = () => !!S?.customerPrivacy?.analyticsProcessingAllowed?.();
  if (S?.customerPrivacy) return Promise.resolve(ok());
  if (!S?.loadFeatures) return Promise.resolve(false);
  return new Promise((r) => {
    S.loadFeatures!([{ name: "consent-tracking-api", version: "0.1" }], (e) => r(!e && ok()));
    setTimeout(() => r(false), 2500);
  });
}

let watching = false;

/**
 * Sends booster numbers: each event key at most once per visit (session), in
 * small batches, as aggregate counts with no identifier. Only runs for shoppers
 * who allow analytics; until then (or without consent) keys wait in memory.
 */
function startStats(ep: string): void {
  const G = ((window as unknown as { Glintfox?: { q?: unknown } }).Glintfox ??= {});
  const waiting = Array.isArray(G.q) ? (G.q as string[]) : [];
  G.q = waiting;
  analyticsAllowed().then((ok) => {
    if (!ok) return;
    let ss: Storage | null = null;
    try {
      ss = sessionStorage;
    } catch {
      /* private mode: dedupe per page only */
    }
    const SKEY = "glintfox:st";
    const sent = new Set((ss?.getItem(SKEY) ?? "").split(","));
    let buf: string[] = [];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const flush = () => {
      if (!buf.length) return;
      const body = JSON.stringify(buf);
      buf = [];
      // text/plain: a "simple" request, no CORS preflight.
      if (!navigator.sendBeacon?.(ep, body)) fetch(ep, { method: "POST", body, keepalive: true }).catch(() => {});
    };
    const push = (k: string) => {
      if (!(STAT_KEYS as readonly string[]).includes(k) || sent.has(k)) return;
      sent.add(k);
      ss?.setItem(SKEY, [...sent].join(","));
      buf.push(k);
      clearTimeout(timer);
      timer = setTimeout(flush, 2000);
    };
    addEventListener("pagehide", flush);
    G.q = { push };
    waiting.forEach(push);
  });
}

/**
 * Impact test group: "h" (holdout, sees no decorations) or "d". Only
 * shoppers who allow analytics take part. For everyone else, and as soon as
 * consent is withdrawn, the stored group is removed and decorations show.
 */
export async function testGroup(u: { on?: boolean; holdout?: number; id?: string }, store: Storage | null): Promise<string | null> {
  if (!store || !u.on || !u.id) return null;
  if (!watching) {
    watching = true;
    document.addEventListener("visitorConsentCollected", (e) => {
      if (!(e as CustomEvent<{ analyticsAllowed?: boolean }>).detail?.analyticsAllowed) store.removeItem(AB_KEY);
    });
  }
  if (!(await analyticsAllowed())) {
    store.removeItem(AB_KEY);
    return null;
  }
  let v = store.getItem(AB_KEY);
  if (!v || v.split(":")[0] !== u.id) {
    v = u.id + ":" + (Math.random() * 100 < (u.holdout ?? 20) ? "h" : "d");
    store.setItem(AB_KEY, v);
  }
  return v.split(":")[1];
}

const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);

export function mountBoost(o: BoostOpts): { destroy(): void } | null {
  const b: Boosters = parseBoost(o.raw);
  if (b.ep) startStats(b.ep);
  if (!anyBoostShown(b)) return null;
  const doc = document;
  const t: Record<string, string> = { ...EN, ...o.ui };
  const [p0, p1, p2] = o.palette ?? ["#b3202a", "#1f6b3a", "#e6c068"];
  const fg = readableOn(p0);
  const lit = p2 || "#ffd43b";
  const cleanups: (() => void)[] = [];
  const store = o.storage;
  const dateFmt = (d: string) => {
    try {
      return new Intl.DateTimeFormat(o.lang, { day: "numeric", month: "long", timeZone: "UTC" }).format(Date.parse(d + "T12:00:00Z"));
    } catch {
      return d;
    }
  };

  if (!doc.getElementById("glintfox-css-boost")) {
    const st = doc.createElement("style");
    st.id = "glintfox-css-boost";
    st.textContent = CSS.replace(/\n/g, "");
    doc.head.appendChild(st);
  }
  const dock = doc.createElement("div");
  dock.className = "gf-dock gf-root";
  dock.style.setProperty("--gf-lit", lit);
  /** First results the dock waits for before it appears (the cart total). */
  const waits: Promise<unknown>[] = [];

  const pill = (cls = "", tag: "div" | "button" = "div") => {
    const n = doc.createElement(tag);
    n.className = `gf-pill ${cls}`;
    n.style.background = p0;
    n.style.color = fg;
    dock.appendChild(n);
    return n;
  };
  const closeBtn = (host: HTMLElement, onClose: () => void) => {
    host.classList.add("gf-dx");
    const x = doc.createElement("button");
    x.type = "button";
    x.className = "gf-x";
    x.setAttribute("aria-label", t.dismiss);
    x.textContent = "×";
    x.addEventListener("click", () => {
      onClose();
      host.remove();
    });
    host.appendChild(x);
  };
  const codeBtn = (host: HTMLElement, code: string, key?: StatKey) => {
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "gf-codebtn";
    btn.textContent = code;
    btn.setAttribute("aria-label", fill(t.copy, { code }));
    const status = doc.createElement("span");
    status.className = "gf-sr";
    status.setAttribute("role", "status");
    status.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)";
    btn.addEventListener("click", async () => {
      let ok = false;
      try {
        await navigator.clipboard.writeText(code);
        ok = true;
      } catch {
        ok = false;
      }
      if (ok && key) stat(key);
      btn.textContent = ok ? t.copied : code;
      status.textContent = ok ? fill(t.copiedSr, { code }) : "";
      setTimeout(() => (btn.textContent = code), 2000);
    });
    host.append(btn, status);
    return btn;
  };

  // Keep the dock clear of sticky add-to-cart bars and cookie banners; hide it while drawers are open.
  const place = () => {
    dock.style.bottom = "";
    const r = dock.getBoundingClientRect();
    const hit = collectSafeBoxes(doc).filter((x) => intersects({ x: r.left, y: r.top, w: r.width, h: r.height }, x));
    if (hit.length) dock.style.bottom = `${Math.max(12, innerHeight - Math.min(...hit.map((x) => x.y)) + 8)}px`;
    dock.classList.toggle("gf-hide", isOverlayOpen(doc));
    dock.classList.toggle("gf-anim", o.animate());
  };
  let placeQueued = false;
  const queuePlace = () => {
    if (placeQueued) return;
    placeQueued = true;
    setTimeout(() => {
      placeQueued = false;
      place();
    }, 200);
  };
  addEventListener("resize", queuePlace);
  const offScroll = onPageScroll(queuePlace, doc);
  const mo = new MutationObserver(queuePlace);
  mo.observe(doc.documentElement, { attributes: true, subtree: true, attributeFilter: ["class", "open", "aria-hidden"] });
  // Dialogs that slide or fade in are only "on screen" once their animation ends.
  doc.addEventListener("transitionend", queuePlace, true);
  doc.addEventListener("animationend", queuePlace, true);
  const tick = setInterval(() => dock.classList.toggle("gf-anim", o.animate()), 1000);
  cleanups.push(() => {
    removeEventListener("resize", queuePlace);
    offScroll();
    doc.removeEventListener("transitionend", queuePlace, true);
    doc.removeEventListener("animationend", queuePlace, true);
    mo.disconnect();
    clearInterval(tick);
  });

  // Delivery deadline.
  const dl = deadlineFor(b.deadlines, o.country, o.tz, o.now());
  const dlKey = dl && `glintfox:dl:${dl.date}`;
  if (dl && store?.getItem(dlKey!) !== "1") {
    const n = pill();
    const span = doc.createElement("span");
    span.textContent = fill(dl.text || t.deadline, { date: dateFmt(dl.date) });
    n.appendChild(span);
    closeBtn(n, () => store?.setItem(dlKey!, "1"));
    stat("dl.v");
  }

  // Shipping cut-off: "Order within 2h 13m to ship today".
  const co0 = cutoffStatus(b.cutoff, o.tz, o.now());
  const coKey = co0 && `glintfox:co:${co0.day}`;
  if (co0 && store?.getItem(coKey!) !== "1") {
    const n = pill();
    const span = doc.createElement("span");
    n.appendChild(span);
    const unit = (v: number, u: string) => new Intl.NumberFormat(o.lang, { style: "unit", unit: u, unitDisplay: "narrow" }).format(v);
    const weekday = (d: string) => {
      try {
        return new Intl.DateTimeFormat(o.lang, { weekday: "long", timeZone: "UTC" }).format(Date.parse(d + "T12:00:00Z"));
      } catch {
        return d;
      }
    };
    let timer: ReturnType<typeof setInterval> | undefined;
    const show = () => {
      const c = cutoffStatus(b.cutoff, o.tz, o.now());
      if (!c) {
        clearInterval(timer);
        n.remove();
        return;
      }
      const m = Math.ceil(c.left / 60000);
      const time = m >= 60 ? `${unit(Math.floor(m / 60), "hour")} ${unit(m % 60, "minute")}` : unit(m, "minute");
      span.textContent = !c.inDays ? fill(b.cutoff.text || t.cutoff, { time }) : c.inDays === 1 ? t.cutoffTomorrow : fill(t.cutoffNext, { day: weekday(c.day) });
    };
    show();
    timer = setInterval(() => !doc.hidden && show(), 20000);
    closeBtn(n, () => store?.setItem(coKey!, "1"));
    cleanups.push(() => clearInterval(timer));
    stat("co.v");
  }

  // Free-shipping lights.
  if (b.freeShip.on) {
    const n = pill("gf-fs");
    n.setAttribute("role", "status");
    const bulbs = doc.createElement("span");
    bulbs.className = "gf-bulbs";
    bulbs.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 8; i++) bulbs.appendChild(doc.createElement("i"));
    const label = doc.createElement("span");
    n.append(bulbs, label);
    n.hidden = true;
    const cur = (window as unknown as { Shopify?: { currency?: { active?: string; rate?: string } } }).Shopify?.currency;
    const rate = Number(cur?.rate) || 1;
    const money = (cents: number, currency: string) => {
      try {
        return new Intl.NumberFormat(o.lang, { style: "currency", currency }).format(cents / 100);
      } catch {
        return (cents / 100).toFixed(2) + " " + currency;
      }
    };
    let last = "";
    const refresh = async () => {
      try {
        const res = await fetch(o.root.replace(/\/?$/, "/") + "cart.js", { credentials: "same-origin", headers: { Accept: "application/json" } });
        const cart = (await res.json()) as { total_price: number; currency: string; item_count: number };
        const total = cart.total_price;
        const goal = Math.round(b.freeShip.threshold * rate * 100);
        const left = Math.max(0, goal - total);
        // Second goal (a free gift or discount): once free shipping is reached, the bulbs light up again towards it.
        const goal2 = b.freeShip.gift ? Math.round(b.freeShip.gift * rate * 100) : 0;
        const left2 = Math.max(0, goal2 - total);
        const next = !left && goal2;
        const share = next ? Math.min(1, (total - goal) / (goal2 - goal)) : goal ? Math.min(1, total / goal) : 1;
        const gift = b.freeShip.giftText;
        const text = !cart.item_count
          ? fill(t.fsFrom, { amount: money(goal, cart.currency) })
          : left
            ? fill(t.fsAway, { amount: money(left, cart.currency) })
            : next
              ? left2
                ? `${t.fsDone} ${fill(t.fsGift, { amount: money(left2, cart.currency), gift })}`
                : fill(t.fsGiftDone, { gift })
              : t.fsDone;
        const done = !!cart.item_count && !left && (!next || !left2);
        bulbs.querySelectorAll("i").forEach((x, i) => x.classList.toggle("gf-on", i < Math.floor(share * 8)));
        n.classList.toggle("gf-done", done);
        if (text !== last) label.textContent = last = text;
        n.hidden = false;
        stat("fs.v");
        if (cart.item_count && !left) stat("fs.g");
        if (cart.item_count && next && !left2) stat("fs.2");
        queuePlace();
      } catch {
        n.hidden = true;
      }
    };
    waits.push(refresh());
    // Themes add to cart in many ways; Resource Timing sees all of them without patching fetch.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const po =
      typeof PerformanceObserver === "function"
        ? new PerformanceObserver((list) => {
            if (list.getEntries().some((e) => /\/cart\/(add|change|update|clear)/.test(e.name))) {
              clearTimeout(timer);
              timer = setTimeout(refresh, 300);
            }
          })
        : null;
    try {
      po?.observe({ type: "resource" });
    } catch {
      /* old browsers: the meter refreshes on the next page */
    }
    addEventListener("pageshow", refresh);
    cleanups.push(() => {
      po?.disconnect();
      removeEventListener("pageshow", refresh);
    });
  }

  // Advent calendar.
  const today = adventToday(b.advent, o.tz, o.now());
  if (today >= 0) {
    const title = b.advent.title || t.adventTitle;
    const openKey = `glintfox:advent:${b.advent.start}`;
    const opened = new Set((store?.getItem(openKey) ?? "").split(",").filter(Boolean));
    const launcher = pill("", "button") as HTMLButtonElement;
    launcher.type = "button";
    launcher.setAttribute("aria-haspopup", "dialog");
    launcher.innerHTML = `<span style="width:20px;height:20px;display:inline-block">${GIFT(p1 || "#fff", fg)}</span>`;
    launcher.append(`${title} · ${fill(t.adventDay, { day: String(today + 1) })}`);

    const dlg = doc.createElement("dialog");
    dlg.className = "gf-adv gf-root";
    dlg.setAttribute("aria-labelledby", "gf-adv-h");
    dlg.style.setProperty("--gf-p", p0);
    dlg.style.setProperty("--gf-pf", fg);
    dlg.style.setProperty("--gf-a", lit);
    const box = doc.createElement("div");
    const h = doc.createElement("h2");
    h.id = "gf-adv-h";
    h.textContent = title;
    const x = doc.createElement("button");
    x.type = "button";
    x.className = "gf-x";
    x.setAttribute("aria-label", t.close);
    x.textContent = "×";
    const ol = doc.createElement("ol");
    const out = doc.createElement("div");
    out.setAttribute("role", "status");
    box.append(h, x, ol, out);
    dlg.appendChild(box);
    doc.body.appendChild(dlg);
    const native = typeof dlg.showModal === "function";
    if (native) dlg.dataset.native = "";

    const show = (i: number) => {
      const d = b.advent.doors[i];
      out.replaceChildren();
      if (!d) return;
      if (d.image) {
        const img = doc.createElement("img");
        img.className = "gf-art";
        img.src = d.image;
        img.alt = "";
        out.appendChild(img);
      }
      if (d.text) {
        const p = doc.createElement("p");
        p.textContent = d.text;
        out.appendChild(p);
      }
      if (d.code && i === today) codeBtn(out, d.code, "ad.k");
      else if (d.code) {
        const p = doc.createElement("p");
        p.textContent = t.adventPast;
        out.appendChild(p);
      }
      if (d.link) {
        const a = doc.createElement("a");
        a.href = d.link;
        a.textContent = t.shop;
        out.append(" ", a);
      }
      if (d.product && d.p) {
        const a = doc.createElement("a");
        a.className = "gf-prod";
        a.href = o.root.replace(/\/?$/, "/") + "products/" + d.product;
        if (d.p.i) {
          const img = doc.createElement("img");
          img.src = d.p.i;
          img.alt = "";
          img.loading = "lazy";
          a.appendChild(img);
        }
        a.append(d.p.t);
        a.addEventListener("click", () => stat("ad.p"));
        out.appendChild(a);
      }
    };
    for (let i = 0; i < b.advent.days; i++) {
      const li = doc.createElement("li");
      const btn = doc.createElement("button");
      btn.type = "button";
      btn.textContent = String(i + 1);
      const day = new Date(Date.parse(b.advent.start + "T12:00:00Z") + i * 864e5).toISOString().slice(0, 10);
      if (i > today) {
        btn.setAttribute("aria-disabled", "true");
        btn.setAttribute("aria-label", `${fill(t.adventDay, { day: String(i + 1) })}. ${fill(t.adventLocked, { date: dateFmt(day) })}`);
      } else {
        btn.setAttribute("aria-label", fill(t.adventDay, { day: String(i + 1) }));
        if (i === today) btn.classList.add("gf-today");
        if (opened.has(String(i))) btn.classList.add("gf-open");
        btn.addEventListener("click", () => {
          stat("ad.o");
          opened.add(String(i));
          store?.setItem(openKey, [...opened].join(","));
          btn.classList.add("gf-open");
          show(i);
        });
      }
      li.appendChild(btn);
      ol.appendChild(li);
    }
    const close = () => {
      if (native) dlg.close();
      else dlg.removeAttribute("open");
      launcher.focus();
    };
    x.addEventListener("click", close);
    dlg.addEventListener("click", (e) => e.target === dlg && close());
    dlg.addEventListener("keydown", (e) => e.key === "Escape" && !native && close());
    stat("ad.v");
    launcher.addEventListener("click", () => {
      if (native) dlg.showModal();
      else dlg.setAttribute("open", "");
      (ol.querySelector<HTMLButtonElement>(".gf-today") ?? x).focus();
    });
    cleanups.push(() => dlg.remove());
  }

  // Catch-a-deal.
  if (b.catch.on) {
    const key = `glintfox:caught:${b.catch.code}`;
    const showCode = (focus: boolean) => {
      const n = pill();
      const span = doc.createElement("span");
      span.textContent = b.catch.text || t.catchFound;
      n.appendChild(span);
      const btn = codeBtn(n, b.catch.code, "ca.k");
      closeBtn(n, () => {});
      queuePlace();
      if (focus) btn.focus();
    };
    if (store?.getItem(key) === "1") showCode(false);
    else {
      let gift: HTMLButtonElement | null = null;
      let raf = 0;
      let spawns = 0;
      const park = () => {
        if (!gift) return;
        const r = dock.getBoundingClientRect();
        gift.style.transform = `translate(${innerWidth - 68}px,${Math.max(8, r.top - 64)}px)`;
      };
      const spawn = () => {
        if (gift || spawns++ > 1) return;
        gift = doc.createElement("button");
        gift.type = "button";
        gift.className = "gf-gift gf-root";
        gift.innerHTML = GIFT(p0, lit);
        gift.setAttribute("aria-label", t.catchLabel);
        stat("ca.v");
        gift.addEventListener("click", () => {
          stat("ca.c");
          store?.setItem(key, "1");
          cancelAnimationFrame(raf);
          gift?.remove();
          gift = null;
          showCode(true);
        });
        doc.body.appendChild(gift);
        if (!o.animate()) return park();
        // Drift down one edge for under 5 seconds (WCAG 2.2.2), then rest above the dock.
        const leftSide = Math.random() < 0.5;
        const x0 = leftSide ? innerWidth * (0.06 + Math.random() * 0.1) : innerWidth * (0.84 - Math.random() * 0.1);
        const stop = Math.max(80, dock.getBoundingClientRect().top - 64);
        const t0 = performance.now();
        const step = (now: number) => {
          if (!gift) return;
          const k = Math.min(1, (now - t0) / 4500);
          if (k >= 1 || !o.animate()) return park();
          const y = -60 + (stop + 60) * k;
          const x = x0 + (innerWidth - 68 - x0) * k * k;
          gift.style.transform = `translate(${Math.round(x + Math.sin(k * 9) * 14)}px,${Math.round(y)}px) rotate(${Math.sin(k * 7) * 12}deg)`;
          raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      };
      const timer = setTimeout(spawn, 6000 + Math.random() * 8000);
      addEventListener("resize", park);
      cleanups.push(() => {
        clearTimeout(timer);
        cancelAnimationFrame(raf);
        removeEventListener("resize", park);
        gift?.remove();
      });
    }
  }

  // The dock appears in one piece once the cart total is known (at most 3 s later), so a
  // pill filling in late never moves the others: on a slow phone that was layout shift.
  let gone = false;
  Promise.race([Promise.all(waits), new Promise((r) => setTimeout(r, 3000))]).then(() => {
    if (gone) return;
    doc.body.appendChild(dock);
    place();
  });
  return {
    destroy() {
      gone = true;
      cleanups.forEach((f) => f());
      dock.remove();
    },
  };
}

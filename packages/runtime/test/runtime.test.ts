// @vitest-environment jsdom
import { createPack, HEADER_KINDS, OCCASION_MOTIFS, type Pack } from "@glintfox/core";
import { describe, expect, it } from "vitest";
import { collectSafeBoxes, detectTier, formatShort, formatSpoken, isOverlayOpen, Scene, split } from "../src";
import { place, rotatePath, star } from "../src/art/prims";
import { header } from "../src/art/pieces";
import { KITS } from "../src/styles";

describe("device tier", () => {
  it("honours the merchant's performance mode", () => {
    expect(detectTier("saver", false, { hardwareConcurrency: 16, deviceMemory: 16 })).toBe("low");
    expect(detectTier("full", true, { hardwareConcurrency: 2, deviceMemory: 1 })).toBe("high");
  });
  it("auto-detects low-end and mobile devices", () => {
    expect(detectTier("auto", false, { hardwareConcurrency: 2 })).toBe("low");
    expect(detectTier("auto", false, { hardwareConcurrency: 8, deviceMemory: 8, connection: { saveData: true } })).toBe("low");
    expect(detectTier("auto", true, { hardwareConcurrency: 8, deviceMemory: 8 })).toBe("mid");
    expect(detectTier("auto", false, { hardwareConcurrency: 8, deviceMemory: 8 })).toBe("high");
    expect(detectTier("auto", false, {})).toBe("mid"); // Safari: unknown → cautious
  });
});

describe("countdown text", () => {
  it("formats visible and spoken forms", () => {
    const ms = ((2 * 24 + 4) * 3600 + 13 * 60 + 9) * 1000;
    expect(split(ms)).toEqual({ d: 2, h: 4, m: 13, s: 9 });
    expect(formatShort(ms)).toBe("2d 04:13:09");
    expect(formatSpoken(ms)).toBe("Ends in 2 days, 4 hours, 13 minutes");
    expect(formatSpoken(61_000)).toBe("Ends in 1 minute");
    expect(formatSpoken(5_000)).toBe("Ends in less than a minute");
  });
});

describe("art", () => {
  it("place() scales and translates absolute and relative path data", () => {
    const [p] = place([{ d: "M0 0L100 100", s: 0, w: 10 }], 10, 20, 50);
    expect(p.d).toBe("M10 20L60 70");
    expect(p.w).toBe(5);
  });
  it("rotatePath rotates around the centre", () => {
    expect(rotatePath("M50 0", 90)).toBe("M100 50");
  });
  it("header decor skips safe zones", () => {
    const all = header("lights", 900, 60, ["star"], {});
    const blocked = header("lights", 900, 60, ["star"], { safe: [[0, 900]] });
    expect(all.length).toBeGreaterThan(10);
    expect(blocked.filter((p) => !p.tex)).toHaveLength(0);
  });
  it("every style renders every header kind to well-formed SVG", () => {
    for (const kit of Object.values(KITS)) {
      for (const kind of HEADER_KINDS) {
        const svg = kit.svg(kit.header(kind, 400, 50, ["holly", "bauble"]), ["#b3202a", "#1f6b3a", "#e6c068", "#ffffff"], { w: 400, h: 50 });
        const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
        expect(doc.querySelector("parsererror"), `${kit.id}/${kind}`).toBeNull();
        expect(svg).toContain('aria-hidden="true"');
      }
      expect(kit.svg([{ d: star(50, 50, 40, 20, 5), f: 0 }], ["#000000", "#ffffff"], { w: 10, h: 10 })).toMatch(/<path/);
    }
  });
});

function mountScene(pack: Pack, extra: Partial<ConstructorParameters<typeof Scene>[0]> = {}) {
  document.body.innerHTML = `<header class="header" style="height:80px"><a href="/cart" id="cart-icon-bubble">Cart</a></header><main></main>`;
  return new Scene({
    pack,
    kit: KITS[pack.style],
    a11y: { pauseControl: true, textSafe: true, motion: "respect" },
    perf: "auto",
    poweredBy: true,
    reducedMotion: true, // jsdom has no canvas: exercise the static path
    storage: null,
    ...extra,
  }).mount();
}

describe("Scene (static mode)", () => {
  it("renders static decor with no canvas under reduced motion", () => {
    const pack = createPack("christmas", "flat");
    const scene = mountScene(pack, { mobile: false });
    expect(document.querySelector(".gf-fx canvas")).toBeNull();
    expect(document.querySelector(".gf-hd svg")).not.toBeNull();
    expect(document.querySelector(".gf-fx")?.className).toContain("gf-static");
    scene.destroy();
    expect(document.querySelector(".gf-root")).toBeNull();
  });

  it("respects device settings (header hidden on mobile by default)", () => {
    const scene = mountScene(createPack("christmas", "flat"), { mobile: true });
    expect(document.querySelector(".gf-hd")).toBeNull();
    scene.destroy();
  });

  it("shows the credit link only when poweredBy is on and keeps all text out of innerHTML", () => {
    const pack = createPack("black-friday", "flat");
    pack.elements.ribbon.text = '<img src=x onerror="alert(1)">';
    pack.elements.ribbon.endsAt = new Date(Date.now() + 3600e3).toISOString();
    const scene = mountScene(pack, { poweredBy: false, mobile: false });
    expect(document.querySelector(".gf-ctl a")).toBeNull();
    expect(document.querySelector(".gf-bar img")).toBeNull();
    expect(document.querySelector(".gf-bar")?.textContent).toContain("<img");
    expect(document.querySelector("[role=timer]")?.textContent).toMatch(/^Ends in/);
    // A countdown is auto-updating content: a pause control must exist (WCAG 2.2.2).
    expect(document.querySelector(".gf-ctl button[aria-pressed]")).not.toBeNull();
    scene.destroy();
  });

  it("detects open drawers and modals", () => {
    document.body.innerHTML = `<cart-drawer class="drawer"></cart-drawer>`;
    expect(isOverlayOpen()).toBe(false);
    document.body.classList.add("overflow-hidden");
    expect(isOverlayOpen()).toBe(true);
    document.body.classList.remove("overflow-hidden");
  });

  it("counts aria-modal dialogs only while they are on screen", () => {
    document.body.innerHTML = `<div id="d" role="dialog" aria-modal="true"></div>`;
    const d = document.getElementById("d")!;
    const at = (x: number, w: number, h: number) => (d.getBoundingClientRect = () => ({ x, y: 0, left: x, top: 0, width: w, height: h, right: x + w, bottom: h, toJSON() {} }) as DOMRect);
    at(innerWidth, 400, 600); // parked off-canvas, like Dawn's closed cart drawer
    expect(isOverlayOpen()).toBe(false);
    at(innerWidth - 400, 44, 2); // collapsed, like a closed search box
    expect(isOverlayOpen()).toBe(false);
    at(innerWidth - 400, 400, 600);
    // jsdom has no checkVisibility; stand in for the browser's opacity/visibility check.
    d.checkVisibility = () => getComputedStyle(d).opacity !== "0";
    d.style.opacity = "0"; // faded out
    expect(isOverlayOpen()).toBe(false);
    d.style.opacity = "";
    expect(isOverlayOpen()).toBe(true);
  });
});

describe("safe zones", () => {
  it("skip controls that are hidden, like a closed search box's field and button", () => {
    document.body.innerHTML = `<header><a href="/cart" id="c">Cart</a><div id="m" style="opacity:0"><input id="q"></div></header>`;
    for (const n of document.querySelectorAll<HTMLElement>("#c, #q")) {
      n.getBoundingClientRect = () => ({ x: 10, y: 10, left: 10, top: 10, width: 44, height: 44, right: 54, bottom: 54, toJSON() {} }) as DOMRect;
      // jsdom has no checkVisibility; stand in for the browser's opacity check (ancestors included).
      n.checkVisibility = () => !n.closest("[style*='opacity:0']");
    }
    expect(collectSafeBoxes()).toHaveLength(1);
    document.getElementById("m")!.removeAttribute("style");
    expect(collectSafeBoxes()).toHaveLength(2);
  });
});

describe("ornament library", () => {
  it("draws every motif an occasion asks for", async () => {
    const { MOTIFS } = await import("../src/art/motifs");
    for (const [occasion, ids] of Object.entries(OCCASION_MOTIFS)) {
      for (const id of ids) expect(MOTIFS[id]?.length, `${occasion}: ${id}`).toBeGreaterThan(0);
    }
  });

  it("every motif is well-formed SVG path data in its 100×100 box", async () => {
    const { MOTIFS } = await import("../src/art/motifs");
    for (const [id, prims] of Object.entries(MOTIFS)) {
      for (const p of prims) {
        expect(p.d, id).toMatch(/^M/);
        expect(p.d, id).not.toMatch(/NaN|undefined/);
      }
    }
  });

  it("Kawaii and Cartoon add faces; other styles leave motifs alone", () => {
    expect(KITS.kawaii.motif("heart").length).toBeGreaterThan(KITS.flat.motif("heart").length);
    expect(KITS.cartoon.motif("apple").length).toBeGreaterThan(KITS.flat.motif("apple").length);
    // Motifs that already have a face are not given a second one.
    expect(KITS.kawaii.motif("ghost").length).toBe(KITS.flat.motif("ghost").length);
  });

  it("an unknown motif draws nothing instead of failing", () => {
    expect(() => KITS.flat.svg(KITS.flat.motif("no-such-motif"), ["#000000", "#ffffff"], { w: 10, h: 10 })).not.toThrow();
  });
});

describe("countdown language", () => {
  it("formats units in the shopper's language", async () => {
    const i18n = await import("../src/i18n");
    const cd = await import("../src/elements/countdown");
    const saved = { ...i18n.UI };
    try {
      i18n.setUi("de", { ends: "Endet in {time}" });
      const ms = (2 * 86400 + 3 * 3600 + 5 * 60) * 1000;
      expect(cd.formatSpoken(ms)).toBe("Endet in 2 Tage, 3 Stunden, 5 Minuten");
      i18n.setUi("en", saved);
      expect(cd.spokenTime(ms)).toBe("2 days, 3 hours, 5 minutes");
    } finally {
      i18n.setUi(undefined, saved);
    }
  });
});

describe("translated strings from Liquid", () => {
  it("decodes the entities Liquid's t filter adds", async () => {
    const { unescapeHtml, decodeStrings } = await import("../src/i18n");
    expect(unescapeHtml("You&#39;ve unlocked free shipping!")).toBe("You've unlocked free shipping!");
    expect(unescapeHtml("Tom &amp; Jerry &quot;Deal&quot; &lt;3 &#x27;x&#X27;")).toBe(`Tom & Jerry "Deal" <3 'x'`);
    expect(unescapeHtml("Plain {amount} text")).toBe("Plain {amount} text");
    expect(unescapeHtml("&unknown; &#0; &nbsp;")).toBe("&unknown; &#0; &nbsp;");
    expect(decodeStrings({ fsDone: "You&#39;ve unlocked free shipping!", n: 3 })).toEqual({ fsDone: "You've unlocked free shipping!", n: 3 });
    expect(decodeStrings(undefined)).toBeUndefined();
  });
});

describe("themes that scroll a wrapper instead of the page", () => {
  it("finds the wrapper, reads its scroll and follows its scroll events (Horizon's .page-wrapper)", async () => {
    const sc = await import("../src/scroller");
    // Horizon: html:has(.page-wrapper), html:has(.page-wrapper) body { overflow: hidden }
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.innerHTML = `<div class="page-wrapper" style="overflow-y:auto"><header class="header" style="height:80px"></header><main></main><div class="drawer" style="overflow-y:auto"></div></div>`;
    const w = document.querySelector<HTMLElement>(".page-wrapper")!;
    Object.defineProperty(w, "clientHeight", { configurable: true, value: innerHeight });
    sc.resetScroller();
    expect(sc.pageScroller()).toBe(w);
    w.scrollTop = 120;
    expect(sc.pageScrollY()).toBe(120);
    let n = 0;
    const off = sc.onPageScroll(() => n++);
    w.dispatchEvent(new Event("scroll"));
    document.querySelector(".drawer")!.dispatchEvent(new Event("scroll"));
    expect(n).toBe(1); // the drawer's own scrolling is not the page scrolling
    off();
    w.dispatchEvent(new Event("scroll"));
    expect(n).toBe(1);

    // The page layer moves into the wrapper so badges and ribbons scroll with the page.
    const scene = new Scene({ pack: createPack("christmas", "flat"), kit: KITS.flat, a11y: { pauseControl: true, textSafe: true, motion: "respect" }, perf: "auto", poweredBy: false, reducedMotion: true, storage: null, mobile: false }).mount();
    expect(document.querySelector(".gf-pg")?.parentElement).toBe(w);
    expect(w.style.position).toBe("relative");
    scene.destroy();
    expect(w.style.position).toBe("");
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
  });

  it("uses the document when the page scrolls normally", async () => {
    const sc = await import("../src/scroller");
    document.body.innerHTML = `<div class="page-wrapper" style="overflow-y:auto"></div>`;
    sc.resetScroller();
    expect(sc.scrollsInWrapper()).toBe(false);
    expect(sc.pageScrollY()).toBe(scrollY);
  });
});

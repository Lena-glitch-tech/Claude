import { readableOn, type RibbonEl } from "@glintfox/core";
import { intersects } from "../safezones";
import { countdown, type Countdown } from "./countdown";
import { el, type Mounted, type SceneCtx, at } from "./types";
import { tx, UI } from "../i18n";
import { injectCss, PROMO_CSS } from "../css";
import { stat } from "../stat";

/**
 * Sale ribbon: a diagonal corner ribbon hanging under the header (decor only),
 * or a dismissible floating promo bar with countdown, discount-code copy
 * button and link. Text is always set with textContent.
 */
export function mountRibbon(s: SceneCtx, cfg: RibbonEl): Mounted {
  const bg = s.pack.palette[0];
  const fg = readableOn(bg);
  const styleCls = `gf-s-${s.pack.style}`;
  let cd: Countdown | null = null;
  const key = `glintfox:bar:${s.pack.id}`;
  injectCss(s.doc, "glintfox-css-promo", PROMO_CSS);

  if (cfg.kind === "bar") {
    if (s.storage?.getItem(key) === "1") return { update() {}, destroy() {} };
    stat("rb.v");
    const bar = el(s.doc, "div", `gf-bar ${styleCls}`, s.ui);
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", UI.promo);
    bar.style.background = bg;
    bar.style.color = fg;
    const text = el(s.doc, "span", "", bar);
    text.textContent = cfg.text;
    if (cfg.endsAt) {
      cd = countdown(s.doc, cfg.endsAt, s.now, () => cd?.node.remove());
      if (cd) bar.appendChild(cd.node);
    }
    if (cfg.code) {
      const btn = el(s.doc, "button", "gf-code", bar);
      btn.type = "button";
      btn.textContent = cfg.code;
      btn.setAttribute("aria-label", tx("copy", cfg.code));
      const status = el(s.doc, "span", "gf-sr", bar);
      status.setAttribute("role", "status");
      btn.addEventListener("click", async () => {
        let ok = false;
        try {
          await navigator.clipboard.writeText(cfg.code);
          ok = true;
        } catch {
          // Older Safari / insecure context fallback.
          const ta = s.doc.createElement("textarea");
          ta.value = cfg.code;
          ta.setAttribute("readonly", "");
          ta.style.cssText = "position:fixed;opacity:0";
          s.doc.body.appendChild(ta);
          ta.select();
          ok = s.doc.execCommand?.("copy") ?? false;
          ta.remove();
        }
        if (ok) stat("rb.c");
        btn.textContent = ok ? UI.copied : cfg.code;
        status.textContent = ok ? tx("copiedSr", cfg.code) : "";
        setTimeout(() => (btn.textContent = cfg.code), 2000);
      });
    }
    if (cfg.link) {
      const a = el(s.doc, "a", "", bar);
      a.href = cfg.link;
      a.textContent = UI.shop;
    }
    const close = el(s.doc, "button", "gf-x", bar);
    close.type = "button";
    close.setAttribute("aria-label", UI.dismiss);
    close.textContent = "×";
    close.addEventListener("click", () => {
      s.storage?.setItem(key, "1");
      destroy();
    });

    const update = () => {
      // Lift the bar above sticky add-to-cart bars and other safe zones near the bottom.
      bar.style.bottom = "16px";
      const r = bar.getBoundingClientRect();
      const hit = s.safe().filter((b) => intersects({ x: r.left, y: r.top, w: r.width, h: r.height }, b));
      if (hit.length) {
        const top = Math.min(...hit.map((b) => b.y));
        bar.style.bottom = `${Math.max(16, s.height() - top + 8)}px`;
      }
    };
    const destroy = () => {
      cd?.destroy();
      bar.remove();
    };
    requestAnimationFrame(update);
    return { update, destroy, setPaused: (p) => cd?.setPaused(p) };
  }

  // Corner ribbon under the header, on the left or right.
  stat("rb.v");
  const host = el(s.doc, "div", `gf-rb ${styleCls}${cfg.corner === "tr" ? " gf-r" : ""}`, s.pg);
  const band = el(s.doc, "div", "", host);
  band.style.background = bg;
  band.style.color = fg;
  const t = el(s.doc, "span", "", band);
  t.textContent = cfg.text;
  if (cfg.endsAt) {
    cd = countdown(s.doc, cfg.endsAt, s.now, () => cd?.node.remove());
    if (cd) band.appendChild(cd.node);
  }
  const update = () => {
    const header = s.find("header");
    const W = s.width();
    const hb = header?.getBoundingClientRect();
    const box = s.toLayer({ x: cfg.corner === "tr" ? (s.root === s.doc.body ? W : s.root.getBoundingClientRect().right) - 150 : s.root === s.doc.body ? 0 : s.root.getBoundingClientRect().left, y: hb ? hb.bottom : s.root.getBoundingClientRect().top, w: 150, h: 150 });
    host.style.cssText = at(box.x, box.y) + (cfg.corner === "tr" ? " scaleX(-1)" : "");
  };
  update();
  return {
    update,
    destroy() {
      cd?.destroy();
      host.remove();
    },
    setPaused: (p) => cd?.setPaused(p),
  };
}

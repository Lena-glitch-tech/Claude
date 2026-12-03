import { intersects } from "../safezones";
import { Chimes } from "./sound";
import { el, type SceneCtx } from "./types";

const PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor"/><rect x="9.5" y="2" width="3.5" height="12" rx="1" fill="currentColor"/></svg>';
const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>';
const NOTE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2v8.3A2.5 2.5 0 1 0 7.5 12.5V5.5l5-1.2v4A2.5 2.5 0 1 0 14 10.5V1z" fill="currentColor"/></svg>';

export interface ControlsOpts {
  pause: boolean;
  paused: boolean;
  onPause(paused: boolean): void;
  sound: { on: boolean; volume: number };
  poweredBy: boolean;
}

/**
 * Theme elements pinned to the bottom of the viewport (sticky add-to-cart bars,
 * cookie banners) under point (x, y): returns the smallest top edge, or null.
 */
export function fixedTopAt(doc: Document, x: number, y: number): number | null {
  let top: number | null = null;
  for (const n of doc.elementsFromPoint?.(x, y) ?? []) {
    if ((n as HTMLElement).closest?.(".fe-root") || n === doc.body || n === doc.documentElement) continue;
    for (let e: Element | null = n; e && e !== doc.body; e = e.parentElement) {
      const pos = getComputedStyle(e).position;
      if (pos === "fixed" || pos === "sticky") {
        const t = e.getBoundingClientRect().top;
        top = top === null ? t : Math.min(top, t);
        break;
      }
    }
  }
  return top;
}

/** Bottom-left control cluster: pause/play (WCAG 2.2.2), opt-in sound, "Powered by". */
export function mountControls(s: SceneCtx, o: ControlsOpts): { destroy(): void; update(): void } {
  const wrap = el(s.doc, "div", "fe-ctl", s.ui);
  let chimes: Chimes | null = null;
  if (o.pause) {
    const b = el(s.doc, "button", "fe-btn", wrap);
    b.type = "button";
    let paused = o.paused;
    const sync = () => {
      b.innerHTML = paused ? PLAY : PAUSE;
      b.setAttribute("aria-pressed", String(paused));
      b.setAttribute("aria-label", paused ? "Play decorations" : "Pause decorations");
      b.title = paused ? "Play decorations" : "Pause decorations";
    };
    sync();
    b.addEventListener("click", () => {
      paused = !paused;
      sync();
      o.onPause(paused);
    });
  }
  if (o.sound.on) {
    const b = el(s.doc, "button", "fe-btn", wrap);
    b.type = "button";
    b.innerHTML = NOTE;
    b.setAttribute("aria-pressed", "false");
    b.setAttribute("aria-label", "Play festive sound");
    b.title = "Play festive sound";
    b.addEventListener("click", () => {
      chimes ??= new Chimes(o.sound.volume);
      if (chimes.playing) chimes.stop();
      else chimes.start();
      b.setAttribute("aria-pressed", String(chimes.playing));
      b.setAttribute("aria-label", chimes.playing ? "Stop festive sound" : "Play festive sound");
    });
  }
  if (o.poweredBy) {
    const a = el(s.doc, "a", "", wrap);
    a.href = "https://apps.shopify.com/festoon";
    a.target = "_blank";
    a.rel = "noopener nofollow";
    a.textContent = "✦ Festoon";
    a.setAttribute("aria-label", "Decorations powered by Festoon (opens in a new tab)");
  }
  if (!wrap.childElementCount) wrap.remove();
  const update = () => {
    if (!wrap.isConnected || s.root !== s.doc.body) return;
    const H = s.height();
    // Left first, then right: stay clear of sticky bars and of buttons/links under the pill.
    for (const side of ["left", "right"] as const) {
      wrap.style.left = side === "left" ? "12px" : "auto";
      wrap.style.right = side === "right" ? "12px" : "auto";
      wrap.style.bottom = "12px";
      const x = side === "left" ? 28 : s.width() - 28;
      const top = fixedTopAt(s.doc, x, H - 28);
      if (top !== null) wrap.style.bottom = `${Math.round(H - top + 8)}px`;
      const r = wrap.getBoundingClientRect();
      if (!s.safe().some((b) => intersects({ x: r.left, y: r.top, w: r.width, h: r.height }, b))) return;
    }
    wrap.style.left = "12px";
    wrap.style.right = "auto";
  };
  requestAnimationFrame(update);
  return {
    update,
    destroy() {
      chimes?.stop();
      wrap.remove();
    },
  };
}

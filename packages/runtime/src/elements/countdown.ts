import { nextEnd } from "@glintfox/core";
import { lang, tx, UI } from "../i18n";

/**
 * Accessible countdown. The visible ticking text is aria-hidden; a separate
 * role="timer" element carries a sentence that updates once a minute, so
 * screen readers can read it on demand without being spammed every second.
 */

export interface Parts {
  d: number;
  h: number;
  m: number;
  s: number;
}

export function split(ms: number): Parts {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

const p2 = (n: number) => String(n).padStart(2, "0");

/** "3 days" / "3 Tage" / "3j": units in the shopper's language, with its plural rules. */
const unit = (n: number, u: string, long?: boolean) =>
  n ? new Intl.NumberFormat(lang, { style: "unit", unit: u, unitDisplay: long ? "long" : "narrow" }).format(n) : "";

export function formatShort(ms: number): string {
  const { d, h, m, s } = split(ms);
  return (d ? unit(d, "day") + " " : "") + `${p2(h)}:${p2(m)}:${p2(s)}`;
}

/** "2 days, 3 hours, 5 minutes" (empty under a minute). */
export function spokenTime(ms: number): string {
  const { d, h, m } = split(ms);
  return [unit(d, "day", true), unit(h, "hour", true), unit(m, "minute", true)].filter(Boolean).join(", ");
}

export function formatSpoken(ms: number): string {
  const w = spokenTime(ms);
  return w ? tx("ends", w) : UI.soon;
}

export interface Countdown {
  node: HTMLElement;
  setPaused(p: boolean): void;
  destroy(): void;
}

/** Counts down to `endsAt`; a repeating one ("…/1", "…/7") starts over at each end. */
export function countdown(doc: Document, endsAt: string, now: () => number, onEnd: () => void): Countdown | null {
  let end = nextEnd(endsAt, now());
  if (end == null) return null;
  const node = doc.createElement("span");
  node.className = "gf-cd";
  const vis = doc.createElement("span");
  vis.setAttribute("aria-hidden", "true");
  const sr = doc.createElement("span");
  sr.className = "gf-sr";
  sr.setAttribute("role", "timer");
  sr.setAttribute("aria-atomic", "true");
  node.append(vis, sr);
  let paused = false;
  let lastMinute = -1;

  const tick = () => {
    let left = end! - now();
    if (left <= 0) {
      end = nextEnd(endsAt, now());
      if (end == null) {
        clearInterval(timer);
        onEnd();
        return;
      }
      left = end - now();
    }
    const minute = Math.floor(left / 60000);
    if (minute !== lastMinute) {
      lastMinute = minute;
      sr.textContent = formatSpoken(left);
    }
    if (paused) {
      // Paused: no ticking seconds, just the remaining days/hours/minutes.
      vis.textContent = spokenTime(left) || UI.soon;
    } else vis.textContent = formatShort(left);
  };
  tick();
  const timer = setInterval(() => {
    if (!doc.hidden) tick();
  }, 1000);

  return {
    node,
    setPaused(p) {
      paused = p;
      tick();
    },
    destroy() {
      clearInterval(timer);
      node.remove();
    },
  };
}

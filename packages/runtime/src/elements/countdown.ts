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

export function formatShort(ms: number): string {
  const { d, h, m, s } = split(ms);
  return (d ? `${d}d ` : "") + `${p2(h)}:${p2(m)}:${p2(s)}`;
}

export function formatSpoken(ms: number): string {
  const { d, h, m } = split(ms);
  const part = (n: number, u: string) => (n ? `${n} ${u}${n === 1 ? "" : "s"}` : "");
  const words = [part(d, "day"), part(h, "hour"), part(m, "minute")].filter(Boolean);
  return words.length ? `Ends in ${words.join(", ")}` : "Ends in less than a minute";
}

export interface Countdown {
  node: HTMLElement;
  setPaused(p: boolean): void;
  destroy(): void;
}

export function countdown(doc: Document, endsAt: string, now: () => number, onEnd: () => void): Countdown | null {
  const end = Date.parse(endsAt);
  if (!Number.isFinite(end) || end <= now()) return null;
  const node = doc.createElement("span");
  node.className = "fe-cd";
  const vis = doc.createElement("span");
  vis.setAttribute("aria-hidden", "true");
  const sr = doc.createElement("span");
  sr.className = "fe-sr";
  sr.setAttribute("role", "timer");
  sr.setAttribute("aria-atomic", "true");
  node.append(vis, sr);
  let paused = false;
  let lastMinute = -1;

  const tick = () => {
    const left = end - now();
    if (left <= 0) {
      clearInterval(timer);
      onEnd();
      return;
    }
    const minute = Math.floor(left / 60000);
    if (minute !== lastMinute) {
      lastMinute = minute;
      sr.textContent = formatSpoken(left);
    }
    if (paused) {
      // Paused: no ticking seconds, just the remaining days/hours/minutes.
      vis.textContent = formatSpoken(left).replace("Ends in ", "");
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

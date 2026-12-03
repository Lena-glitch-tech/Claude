/**
 * Opt-in ambient sound, synthesised with Web Audio (no audio files, nothing
 * to license). Never autoplays: an AudioContext is only created inside the
 * click handler of the sound button.
 */
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; // C major pentatonic, C5–C6

export class Chimes {
  private ctx: AudioContext | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  playing = false;

  constructor(private volume: number) {}

  start(): void {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx ??= new AC();
    void this.ctx.resume();
    this.playing = true;
    this.note();
    this.timer = setInterval(() => this.note(), 1400);
  }

  stop(): void {
    this.playing = false;
    clearInterval(this.timer);
    void this.ctx?.suspend();
  }

  private note(): void {
    const ctx = this.ctx;
    if (!ctx || document.hidden) return;
    const t = ctx.currentTime;
    const f = SCALE[(Math.random() * SCALE.length) | 0];
    const gain = ctx.createGain();
    const peak = (this.volume / 100) * 0.08;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    gain.connect(ctx.destination);
    for (const [mul, g] of [[1, 1], [2.76, 0.25], [5.4, 0.08]]) {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f * mul;
      og.gain.value = g;
      o.connect(og).connect(gain);
      o.start(t);
      o.stop(t + 2.3);
    }
  }
}

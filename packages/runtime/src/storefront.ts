/**
 * Storefront entry (festoon.js). Loaded with `defer` by the app embed and
 * does nothing until the page has loaded and the browser is idle.
 *
 * Reads <script type="application/json" id="festoon-data">{cfg, ctx}</script>
 * written by blocks/festoon-embed.liquid: no network request for config.
 */
import { enforcePlan, localizePack, matchesPage, parseConfig, planAt, resolveActivePack, type Pack } from "@festoon/core";
import { setUi, type UiKey } from "./i18n";
import { whenIdle } from "./env";
import { Scene } from "./scene";
import type { StyleKit } from "./styles/types";

interface EmbedData {
  cfg: unknown;
  ctx: {
    /** template.name */ t: string;
    /** request.path */ p: string;
    /** localization.country.iso_code */ c: string;
    /** request.design_mode */ d?: boolean;
    /** URL of festoon.js; style and art chunks sit next to it. */ b?: string;
    /** texture → image URL */ x?: Record<string, string>;
    /** request.locale.iso_code */ l?: string;
    /** UI strings from the theme extension's locale files (shopper's language). */ i?: Partial<Record<UiKey, string>>;
  };
}

type Art = StyleKit extends { addArt(m: infer M): void } ? M : never;

interface FestoonApi {
  styles: Record<string, StyleKit>;
  art: Record<string, Art>;
  registerStyle(kit: StyleKit): void;
  registerArt(occasion: string, motifs: Art): void;
  scene?: Scene | null;
  pause(): void;
  resume(): void;
  destroy(): void;
  version: string;
}

const w = window as unknown as { Festoon?: FestoonApi; __festoonStyles?: StyleKit[]; __festoonArt?: [string, Art][] };
const waiters: Record<string, () => void> = {};

const api: FestoonApi = (w.Festoon = {
  styles: w.Festoon?.styles ?? {},
  art: w.Festoon?.art ?? {},
  registerStyle(kit) {
    api.styles[kit.id] = kit;
    waiters[kit.id]?.();
  },
  registerArt(occasion, motifs) {
    api.art[occasion] = motifs;
    waiters["a:" + occasion]?.();
  },
  pause: () => api.scene?.setPaused(true),
  resume: () => api.scene?.setPaused(false),
  destroy: () => {
    api.scene?.destroy();
    api.scene = null;
  },
  version: "__VERSION__",
});
for (const k of w.__festoonStyles ?? []) api.registerStyle(k);
for (const [o, m] of w.__festoonArt ?? []) api.registerArt(o, m);

/** Loads a chunk once; resolves when it registers itself (or fails / times out). */
function load(key: string, url: string | undefined, ready: () => unknown): Promise<void> {
  if (ready() || !url) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => resolve();
    waiters[key] = done;
    const s = document.createElement("script");
    s.src = url;
    s.async = true;
    s.onerror = done;
    document.head.appendChild(s);
    setTimeout(done, 8000);
  });
}

function boot(): void {
  const node = document.getElementById("festoon-data");
  if (!node) return;
  let data: EmbedData;
  try {
    data = JSON.parse(node.textContent || "");
  } catch {
    return;
  }
  const q = new URLSearchParams(location.search);
  if (q.get("festoon") === "off") return;

  const now = Date.now();
  let cfg = parseConfig(data.cfg);
  // A Season Pass may have expired since the snapshot was published.
  const plan = planAt(cfg, now);
  if (plan !== cfg.plan) cfg = enforcePlan(cfg, plan);

  const ctx = data.ctx;
  let pack: Pack | undefined = q.get("festoon_preview") ? cfg.packs.find((p) => p.id === q.get("festoon_preview")) : undefined;
  let until: number | undefined;
  if (!pack) {
    const res = resolveActivePack(cfg, now, ctx.c);
    if (!res) return;
    pack = res.pack;
    until = res.until;
  }
  if (!matchesPage(pack.targeting, { template: ctx.t, path: ctx.p })) return;
  setUi(ctx.l, ctx.i);
  const chosen = localizePack(pack, ctx.l);

  // Chunks sit next to festoon.js: festoon-style-<style>.js and festoon-art-<occasion>.js.
  const url = (file: string) => ctx.b && ctx.b.replace(/festoon\.js(?=[?#]|$)/, file);
  const style = chosen.style;
  const arts = [chosen.occasion];
  if (chosen.elements.header.kind === "stockings") arts.push("christmas");

  whenIdle(async () => {
    await Promise.all([
      load(style, url(`festoon-style-${style}.js`), () => api.styles[style]),
      ...arts.map((o) => load("a:" + o, url(`festoon-art-${o}.js`), () => api.art[o])),
    ]);
    const kit = api.styles[style] ?? null;
    if (kit) for (const o of arts) if (api.art[o]) kit.addArt(api.art[o]);
    if (kit && ctx.x) kit.textures = ctx.x;
    api.scene = new Scene({
      pack: chosen,
      kit,
      a11y: cfg.a11y,
      perf: cfg.perf,
      poweredBy: cfg.poweredBy,
      watchOverlays: true,
      stagger: true,
    }).mount();
  });

  // Switch packs when the active schedule window ends during a long visit.
  if (until && until - now < 864e5) {
    setTimeout(() => {
      api.destroy();
      boot();
    }, until - now + 1000);
  }
}

boot();

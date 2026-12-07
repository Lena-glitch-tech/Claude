/**
 * Storefront entry (glintfox.js). Loaded with `defer` by the app embed and
 * does nothing until the page has loaded and the browser is idle.
 *
 * Reads <script type="application/json" id="glintfox-data">{cfg, ctx}</script>
 * written by blocks/glintfox-embed.liquid: no network request for config.
 */
import { enforcePlan, localizePack, matchesPage, parseConfig, planAt, PLANS, resolveActivePack, type Pack, type SouthPatch } from "@glintfox/core";
import { decodeStrings, setUi, UI, type UiKey } from "./i18n";
import type { BoostOpts } from "./boost";
import { whenIdle } from "./env";
import { Scene } from "./scene";
import type { StyleKit } from "./styles/types";
import type { mountRibbon } from "./elements/ribbon";

interface EmbedData {
  cfg: unknown;
  ctx: {
    /** template.name */ t: string;
    /** request.path */ p: string;
    /** localization.country.iso_code */ c: string;
    /** request.design_mode */ d?: boolean;
    /** URL of glintfox.js; style and art chunks sit next to it. */ b?: string;
    /** texture → image URL */ x?: Record<string, string>;
    /** request.locale.iso_code */ l?: string;
    /** UI strings from the theme extension's locale files (shopper's language). */ i?: Partial<Record<UiKey, string>>;
  };
}

type Art = StyleKit extends { addArt(m: infer M): void } ? M : never;

interface GlintfoxApi {
  styles: Record<string, StyleKit>;
  art: Record<string, Art>;
  registerStyle(kit: StyleKit): void;
  registerArt(occasion: string, motifs: Art): void;
  /** Set by glintfox-boost.js. */
  boost?: (o: BoostOpts) => { destroy(): void } | null;
  /** Southern-hemisphere variant of a pack, or the pack itself (glintfox-boost.js). */
  south?: (pack: Pack, patch: SouthPatch | undefined, country: string) => Pack;
  group?: (u: { on?: boolean; holdout?: number; id?: string }, store: Storage | null) => Promise<string | null>;
  boosted?: { destroy(): void } | null;
  /** The promo ribbon and bar (glintfox-promo.js). */
  promo?: typeof mountRibbon;
  /** Gives the promo chunk the shopper's language and strings. */
  promoUi?: typeof setUi;
  /** Booster numbers waiting for the booster chunk (see stat.ts). */
  q?: unknown;
  scene?: Scene | null;
  pause(): void;
  resume(): void;
  destroy(): void;
  version: string;
}

const w = window as unknown as { Glintfox?: GlintfoxApi; __glintfoxStyles?: StyleKit[]; __glintfoxArt?: [string, Art][] };
const waiters: Record<string, () => void> = {};

/** The parts of the raw snapshot the core reads without parsing all boosters. */
interface RawCfg {
  /** Present only when a booster shows or the impact test runs (see compileForStorefront). */
  boost?: { uplift?: { on?: boolean; holdout?: number; id?: string } };
  south?: Record<string, SouthPatch>;
}

interface ShopifyGlobal {
  routes?: { root?: string };
}

function storage(): Storage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

const api: GlintfoxApi = (w.Glintfox = {
  boost: w.Glintfox?.boost,
  promo: w.Glintfox?.promo,
  promoUi: w.Glintfox?.promoUi,
  q: w.Glintfox?.q,
  styles: w.Glintfox?.styles ?? {},
  art: w.Glintfox?.art ?? {},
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
    api.boosted?.destroy();
    api.scene = api.boosted = null;
  },
  version: "__VERSION__",
});
for (const k of w.__glintfoxStyles ?? []) api.registerStyle(k);
for (const [o, m] of w.__glintfoxArt ?? []) api.registerArt(o, m);

/** Loads a chunk once; resolves when it registers itself (or fails / times out). */
function load(key: string, url: string | undefined, ready: () => unknown): Promise<void> {
  if (ready() || !url) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => resolve();
    waiters[key] = done;
    const s = document.createElement("script");
    s.src = url;
    s.async = true;
    s.onerror = s.onload = done;
    document.head.appendChild(s);
    setTimeout(done, 8000);
  });
}

function boot(): void {
  const node = document.getElementById("glintfox-data");
  if (!node) return;
  let data: EmbedData;
  try {
    data = JSON.parse(node.textContent || "");
  } catch {
    return;
  }
  const q = new URLSearchParams(location.search);
  if (q.get("glintfox") === "off") return;

  const now = Date.now();
  let cfg = parseConfig(data.cfg);
  // A Season Pass may have expired since the snapshot was published.
  const plan = planAt(cfg, now);
  if (plan !== cfg.plan) cfg = enforcePlan(cfg, plan);

  const ctx = data.ctx;
  ctx.i = decodeStrings(ctx.i);
  const raw = (data.cfg ?? {}) as RawCfg;
  const ent = PLANS[cfg.plan];
  const preview = q.get("glintfox_preview");
  let pack: Pack | undefined = preview ? cfg.packs.find((p) => p.id === preview) : undefined;
  let until: number | undefined;
  if (!pack) {
    const res = resolveActivePack(cfg, now, ctx.c);
    pack = res?.pack;
    until = res?.until;
  }
  if (pack && !matchesPage(pack.targeting, { template: ctx.t, path: ctx.p })) pack = undefined;
  const rb = raw.boost;
  const boosters = cfg.enabled && ent.boosters && !!rb;
  if (!pack && !boosters) return;
  setUi(ctx.l, ctx.i);

  // Chunks sit next to glintfox.js: glintfox-style-<style>.js and glintfox-art-<occasion>.js.
  const url = (file: string) => ctx.b && ctx.b.replace(/glintfox\.js(?=[?#]|$)/, file);
  const store = storage();
  const boostJs = url("glintfox-boost.js");

  whenIdle(async () => {
    // The impact test is skipped in the theme editor and in previews.
    if (!ctx.d && !preview && ent.uplift && rb?.uplift?.on) {
      await load("boost", boostJs, () => api.group);
      // Holdout: no decorations. Boosters (codes, deadlines, free shipping) still
      // show, so both groups get the same offers and only the decorations differ.
      if ((await api.group?.(rb.uplift, store)) === "h") pack = undefined;
    }
    // Southern patches live in the booster chunk; it loads only when one exists.
    const patch = pack && raw.south?.[pack.id];
    if (patch) await load("boost", boostJs, () => api.south);
    const chosen = pack && localizePack(api.south?.(pack, patch, ctx.c) ?? pack, ctx.l);
    if (chosen) {
      const style = chosen.style;
      const arts = [chosen.occasion];
      if (chosen.elements.header.kind === "stockings") arts.push("christmas");
      await Promise.all([
        load(style, url(`glintfox-style-${style}.js`), () => api.styles[style]),
        chosen.elements.ribbon.on && load("promo", url("glintfox-promo.js"), () => api.promo),
        ...arts.map((o) => load("a:" + o, url(`glintfox-art-${o}.js`), () => api.art[o])),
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
        promo: api.promo && (api.promoUi?.(ctx.l, ctx.i), api.promo),
      }).mount();
    }
    if (boosters) {
      await load("boost", boostJs, () => api.boost);
      const S = (window as unknown as { Shopify?: ShopifyGlobal }).Shopify;
      api.boosted = api.boost?.({
        raw: rb,
        tz: cfg.tz,
        country: ctx.c,
        lang: ctx.l,
        ui: UI as unknown as Record<string, string>,
        palette: chosen?.palette,
        animate: () => (api.scene ? api.scene.ctx.animate() : cfg.a11y.motion !== "always-static"),
        storage: store,
        now: Date.now,
        root: S?.routes?.root || "/",
      });
    }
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

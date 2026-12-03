/**
 * Storefront entry (festoon.js). Loaded with `defer` by the app embed and
 * does nothing until the page has loaded and the browser is idle.
 *
 * Reads <script type="application/json" id="festoon-data">{cfg, ctx}</script>
 * written by blocks/festoon-embed.liquid: no network request for config.
 */
import { enforcePlan, matchesPage, parseConfig, planAt, resolveActivePack, type Pack } from "@festoon/core";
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
    /** style → script URL */ s: Record<string, string>;
    /** texture → image URL */ x?: Record<string, string>;
  };
}

interface FestoonApi {
  styles: Record<string, StyleKit>;
  registerStyle(kit: StyleKit): void;
  scene?: Scene | null;
  pause(): void;
  resume(): void;
  destroy(): void;
  version: string;
}

const w = window as unknown as { Festoon?: FestoonApi; __festoonStyles?: StyleKit[] };
const waiters: Record<string, () => void> = {};

const api: FestoonApi = (w.Festoon = {
  styles: w.Festoon?.styles ?? {},
  registerStyle(kit) {
    api.styles[kit.id] = kit;
    waiters[kit.id]?.();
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

function loadStyle(style: string, url: string | undefined): Promise<StyleKit | null> {
  if (api.styles[style]) return Promise.resolve(api.styles[style]);
  if (!url) return Promise.resolve(null);
  return new Promise((resolve) => {
    const done = () => resolve(api.styles[style] ?? null);
    waiters[style] = done;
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
  const chosen = pack;

  whenIdle(async () => {
    const kit = await loadStyle(chosen.style, ctx.s?.[chosen.style]);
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

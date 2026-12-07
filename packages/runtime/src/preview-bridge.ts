/**
 * Runs inside the admin's placement-editor iframe (a sandboxed snapshot of the
 * merchant's storefront). Renders the pack it is sent and reports where the
 * header and hero are, so the admin can draw drop zones over them.
 */
import type { A11ySettings, Pack } from "@glintfox/core";
import { throttle } from "./env";
import { Scene } from "./scene";
import { onPageScroll } from "./scroller";
import { KITS } from "./styles";

interface RenderMsg {
  type: "glintfox:render";
  pack: Pack;
  a11y: A11ySettings;
  poweredBy: boolean;
  textures: Record<string, string>;
}

let scene: Scene | null = null;

const rect = (el: Element | null | undefined) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.left, y: r.top, w: r.width, h: r.height };
};

function report() {
  parent.postMessage(
    {
      type: "glintfox:geometry",
      header: rect(scene?.ctx.find("header")),
      hero: rect(scene?.ctx.find("hero")),
      w: innerWidth,
      h: innerHeight,
    },
    "*",
  );
}

addEventListener("message", (e: MessageEvent<RenderMsg>) => {
  if (e.source !== parent || e.data?.type !== "glintfox:render") return;
  const { pack, a11y, poweredBy, textures } = e.data;
  scene?.destroy();
  const kit = KITS[pack.style];
  kit.textures = textures;
  scene = new Scene({ pack, kit, a11y, perf: "full", poweredBy, storage: null }).mount();
  report();
});

onPageScroll(throttle(report, 100));
addEventListener("resize", throttle(report, 100));
// Links inside the snapshot must not navigate the iframe away.
addEventListener("click", (e) => {
  if ((e.target as Element).closest?.("a,form button,[type=submit]")) e.preventDefault();
}, true);
addEventListener("submit", (e) => e.preventDefault(), true);
parent.postMessage({ type: "glintfox:ready" }, "*");

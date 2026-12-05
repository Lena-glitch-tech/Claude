import { useEffect, useRef } from "react";
import type { Pack } from "@glintfox/core";
import { Scene } from "@glintfox/runtime";
import { KITS } from "@glintfox/runtime/styles";
import { DEMO_HANDLES, miniStoreHtml } from "./miniStore";

for (const kit of Object.values(KITS)) {
  kit.textures = { pine: "/glintfox/glintfox-pine.png", bokeh: "/glintfox/glintfox-bokeh.png" };
}

/** Badge items for the demo products, so badges show in previews. */
function withDemoBadges(pack: Pack): Pack {
  const items = Object.keys(pack.elements.badges.items).length
    ? pack.elements.badges.items
    : { [DEMO_HANDLES[0]]: pack.elements.badges.text, [DEMO_HANDLES[2]]: "-20%" };
  return { ...pack, elements: { ...pack.elements, badges: { ...pack.elements.badges, items } } };
}

export interface PackPreviewProps {
  pack: Pack;
  height?: number;
  /** false = static decor only (gallery grid); animates on hover when `animateOnHover`. */
  animate?: boolean;
  animateOnHover?: boolean;
  mobile?: boolean;
  label?: string;
}

/** Live, contained render of a pack on a demo storefront using the real runtime. */
export function PackPreview({ pack, height = 220, animate = true, animateOnHover = false, mobile = false, label }: PackPreviewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const key = JSON.stringify(pack);

  const mount = (moving: boolean) => {
    const root = ref.current;
    if (!root) return;
    sceneRef.current?.destroy();
    root.innerHTML = miniStoreHtml();
    sceneRef.current = new Scene({
      pack: withDemoBadges(pack),
      kit: KITS[pack.style],
      a11y: { pauseControl: false, textSafe: false, motion: moving ? "respect" : "always-static" },
      perf: "auto",
      poweredBy: false,
      root,
      contained: true,
      mobile,
      tier: "mid",
      storage: null,
    }).mount();
  };

  useEffect(() => {
    mount(animate);
    return () => sceneRef.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, animate, mobile]);

  return (
    <div
      ref={ref}
      role="img"
      aria-label={label ?? `Preview of ${pack.name}`}
      onMouseEnter={animateOnHover ? () => mount(true) : undefined}
      onMouseLeave={animateOnHover ? () => mount(false) : undefined}
      onFocus={animateOnHover ? () => mount(true) : undefined}
      onBlur={animateOnHover ? () => mount(false) : undefined}
      tabIndex={animateOnHover ? 0 : undefined}
      style={{ height, position: "relative", overflow: "hidden", borderRadius: 8, background: "#fff", border: "1px solid var(--p-color-border-secondary, #e3e3e3)", maxWidth: mobile ? 390 : undefined, margin: mobile ? "0 auto" : undefined }}
    />
  );
}

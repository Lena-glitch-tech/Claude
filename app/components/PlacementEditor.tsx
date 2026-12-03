import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent } from "react";
import { Banner, BlockStack, Button, ButtonGroup, InlineStack, Select, Spinner, Text } from "@shopify/polaris";
import type { A11ySettings, Corner, Pack } from "@festoon/core";

type Chip = "header" | "corner" | "hero" | "ribbon" | "bar";
type Rect = { x: number; y: number; w: number; h: number };
interface Geometry {
  header: Rect | null;
  hero: Rect | null;
  w: number;
  h: number;
}

const CHIPS: { id: Chip; label: string }[] = [
  { id: "header", label: "Garland / lights" },
  { id: "corner", label: "Corner ornament" },
  { id: "hero", label: "Hero frame" },
  { id: "ribbon", label: "Corner ribbon" },
  { id: "bar", label: "Promo bar" },
];

interface Zone {
  id: string;
  label: string;
  accepts: Chip;
  box: Rect;
  filled: boolean;
  apply(p: Pack, on: boolean): Pack;
}

const set = <K extends keyof Pack["elements"]>(p: Pack, k: K, patch: Partial<Pack["elements"][K]>): Pack => ({
  ...p,
  elements: { ...p.elements, [k]: { ...p.elements[k], ...patch } },
});

function zonesFor(pack: Pack, g: Geometry, mobile: boolean): Zone[] {
  const el = pack.elements;
  const dev = mobile ? "mobile" : "desktop";
  const hb = g.header ? g.header.y + g.header.h : 0;
  const shown = (d: { desktop: boolean; mobile: boolean }) => d[dev];
  const corner = (c: Corner, label: string, x: number, y: number): Zone => ({
    id: c,
    label,
    accepts: "corner",
    box: { x, y, w: 84, h: 84 },
    filled: el.corners.on && shown(el.corners.devices) && el.corners.positions.includes(c),
    apply: (p, on) => {
      const positions = on ? [...new Set([...p.elements.corners.positions, c])] : p.elements.corners.positions.filter((x) => x !== c);
      return set(p, "corners", { on: positions.length > 0, positions, devices: { ...p.elements.corners.devices, [dev]: true } });
    },
  });
  const zones: Zone[] = [
    {
      id: "top",
      label: "Top of page",
      accepts: "header",
      box: { x: 0, y: 0, w: g.w, h: 30 },
      filled: el.header.on && shown(el.header.devices) && el.header.anchor === "top",
      apply: (p, on) => set(p, "header", { on, anchor: "top", devices: { ...p.elements.header.devices, [dev]: true } }),
    },
    {
      id: "under-header",
      label: "Below header",
      accepts: "header",
      box: { x: 120, y: hb, w: Math.max(60, g.w - 240), h: 34 },
      filled: el.header.on && shown(el.header.devices) && el.header.anchor === "header",
      apply: (p, on) => set(p, "header", { on, anchor: "header", devices: { ...p.elements.header.devices, [dev]: true } }),
    },
    {
      id: "ribbon-tl",
      label: "Ribbon left",
      accepts: "ribbon",
      box: { x: 0, y: hb, w: 110, h: 70 },
      filled: el.ribbon.on && el.ribbon.kind === "corner" && el.ribbon.corner === "tl",
      apply: (p, on) => set(p, "ribbon", { on, kind: "corner", corner: "tl" }),
    },
    {
      id: "ribbon-tr",
      label: "Ribbon right",
      accepts: "ribbon",
      box: { x: g.w - 110, y: hb, w: 110, h: 70 },
      filled: el.ribbon.on && el.ribbon.kind === "corner" && el.ribbon.corner === "tr",
      apply: (p, on) => set(p, "ribbon", { on, kind: "corner", corner: "tr" }),
    },
    corner("tl", "Top left", 0, 0),
    corner("tr", "Top right", g.w - 84, 0),
    corner("bl", "Bottom left", 0, g.h - 84),
    corner("br", "Bottom right", g.w - 84, g.h - 84),
    {
      id: "bar",
      label: "Promo bar",
      accepts: "bar",
      box: { x: g.w / 2 - 150, y: g.h - 70, w: 300, h: 56 },
      filled: el.ribbon.on && el.ribbon.kind === "bar",
      apply: (p, on) => set(p, "ribbon", { on, kind: "bar" }),
    },
  ];
  if (g.hero) {
    zones.push({
      id: "hero",
      label: "Hero frame",
      accepts: "hero",
      box: { x: g.hero.x + 20, y: Math.max(g.hero.y, hb + 40) + 20, w: Math.max(80, g.hero.w - 40), h: Math.max(60, Math.min(g.hero.h, g.h - g.hero.y) - 60) },
      filled: el.hero.on && shown(el.hero.devices),
      apply: (p, on) => set(p, "hero", { on, devices: { ...p.elements.hero.devices, [dev]: true } }),
    });
  }
  return zones.filter((z) => z.box.y < g.h && z.box.y + z.box.h > 0);
}

export interface PlacementEditorProps {
  pack: Pack;
  onChange(p: Pack): void;
  a11y: A11ySettings;
  poweredBy: boolean;
}

/**
 * Visual placement: a sandboxed snapshot of the merchant's real storefront
 * with the runtime rendering the pack, and drop zones laid over it. Drag an
 * element onto a zone — or select it and press a zone (keyboard) — to place it.
 */
export function PlacementEditor({ pack, onChange, a11y, poweredBy }: PlacementEditorProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const outer = useRef<HTMLDivElement>(null);
  const [path, setPath] = useState("/");
  const [mobile, setMobile] = useState(false);
  const [doc, setDoc] = useState<{ html: string; mock: boolean; reason?: string } | null>(null);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const [ready, setReady] = useState(false);
  const [chip, setChip] = useState<Chip | null>(null);
  const [dragging, setDragging] = useState<Chip | null>(null);
  const [scale, setScale] = useState(1);
  const W = mobile ? 390 : 1280;
  const H = mobile ? 760 : 800;

  useEffect(() => {
    setDoc(null);
    setReady(false);
    fetch(`/api/preview?path=${encodeURIComponent(path)}`)
      .then((r) => r.json())
      .then(setDoc)
      .catch(() => setDoc({ html: "<p>Preview unavailable</p>", mock: true, reason: "error" }));
  }, [path]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === "festoon:ready") setReady(true);
      if (e.data?.type === "festoon:geometry") setGeo(e.data as Geometry);
    };
    addEventListener("message", onMsg);
    return () => removeEventListener("message", onMsg);
  }, []);

  const render = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: "festoon:render", pack, a11y, poweredBy, textures: { pine: `${location.origin}/festoon/festoon-pine.webp`, bokeh: `${location.origin}/festoon/festoon-bokeh.webp` } },
      "*",
    );
  }, [pack, a11y, poweredBy]);

  useEffect(() => {
    if (ready) render();
  }, [ready, render, mobile]);

  useEffect(() => {
    const el = outer.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [W]);

  const zones = useMemo(() => (geo ? zonesFor(pack, geo, mobile) : []), [geo, pack, mobile]);
  const active = dragging ?? chip;

  const drop = (z: Zone, c: Chip | null) => {
    if (!c || c !== z.accepts) return;
    onChange(z.apply(pack, true));
    setChip(null);
    setDragging(null);
  };

  const zoneStyle = (z: Zone): CSSProperties => {
    const accepting = active === z.accepts;
    return {
      position: "absolute",
      left: z.box.x,
      top: z.box.y,
      width: z.box.w,
      height: z.box.h,
      border: `2px dashed ${accepting ? "#005bd3" : z.filled ? "rgba(0,128,96,.8)" : "transparent"}`,
      background: accepting ? "rgba(0,91,211,.12)" : z.filled ? "rgba(0,128,96,.06)" : "transparent",
      borderRadius: 6,
      pointerEvents: active ? (accepting ? "auto" : "none") : z.filled ? "auto" : "none",
      display: "flex",
      alignItems: "flex-start",
      justifyContent: "flex-start",
      padding: 2,
      font: "600 12px/1.2 system-ui,sans-serif",
      color: accepting ? "#003a8c" : "#0b5d47",
      cursor: accepting ? "copy" : "default",
    };
  };

  return (
    <BlockStack gap="300">
      <InlineStack align="space-between" blockAlign="center" gap="200" wrap>
        <ButtonGroup variant="segmented">
          <Button pressed={!mobile} onClick={() => setMobile(false)}>Desktop</Button>
          <Button pressed={mobile} onClick={() => setMobile(true)}>Mobile</Button>
        </ButtonGroup>
        <div style={{ minWidth: 220 }}>
          <Select label="Page" labelInline options={[{ label: "Home", value: "/" }, { label: "All products", value: "/collections/all" }, { label: "Cart", value: "/cart" }]} value={path} onChange={setPath} />
        </div>
      </InlineStack>
      <InlineStack gap="200" wrap>
        <Text as="span" tone="subdued">Drag onto the page:</Text>
        {CHIPS.map((c) => (
          <div
            key={c.id}
            draggable
            onDragStart={(e: DragEvent) => {
              e.dataTransfer.setData("text/plain", c.id);
              e.dataTransfer.effectAllowed = "copy";
              setDragging(c.id);
            }}
            onDragEnd={() => setDragging(null)}
          >
            <Button size="slim" pressed={chip === c.id} onClick={() => setChip(chip === c.id ? null : c.id)} accessibilityLabel={`${c.label}: select, then choose a highlighted spot on the page`}>
              {c.label}
            </Button>
          </div>
        ))}
      </InlineStack>
      {doc?.mock && (
        <Banner tone="info">
          {doc.reason === "password"
            ? "Your store is password protected, so this preview uses a demo storefront. Use “View on store” or the theme editor to see your real pages."
            : "We couldn't load your storefront, so this preview uses a demo storefront."}
        </Banner>
      )}
      <div ref={outer} style={{ width: "100%", height: H * scale, position: "relative", overflow: "hidden", borderRadius: 8, border: "1px solid #ddd", background: "#f6f6f7" }}>
        {!doc && (
          <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center" }}>
            <Spinner accessibilityLabel="Loading your storefront" />
          </div>
        )}
        <div style={{ width: W, height: H, transform: `scale(${scale})`, transformOrigin: "top left", position: "absolute", left: mobile ? `calc(50% - ${(W * scale) / 2}px)` : 0, top: 0 }}>
          {doc && (
            <iframe
              key={`${path}-${mobile}`}
              ref={frame}
              title="Storefront preview"
              sandbox="allow-scripts"
              srcDoc={doc.html}
              style={{ width: W, height: H, border: 0, background: "#fff" }}
            />
          )}
          <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            {zones.map((z) => (
              <div
                key={z.id}
                role="button"
                tabIndex={active === z.accepts || z.filled ? 0 : -1}
                aria-label={z.filled ? `${z.label}: placed. Press to remove.` : `Place here: ${z.label}`}
                style={zoneStyle(z)}
                onDragOver={(e) => {
                  if (dragging === z.accepts) e.preventDefault();
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  drop(z, (e.dataTransfer.getData("text/plain") as Chip) || dragging);
                }}
                onClick={() => (active ? drop(z, active) : z.filled && onChange(z.apply(pack, false)))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    if (active) drop(z, active);
                    else if (z.filled) onChange(z.apply(pack, false));
                  }
                }}
              >
                {(active === z.accepts || z.filled) && (
                  <span style={{ background: "rgba(255,255,255,.92)", borderRadius: 4, padding: "2px 5px" }}>
                    {z.label}
                    {z.filled && !active ? " ✕" : ""}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <Text as="p" tone="subdued" variant="bodySm">
        Placed spots are outlined in green — click one to remove it. Desktop and mobile placements are separate.
      </Text>
    </BlockStack>
  );
}

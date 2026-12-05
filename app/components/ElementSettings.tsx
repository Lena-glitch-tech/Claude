import type { ReactNode } from "react";
import { BlockStack, Card, Checkbox, ChoiceList, Collapsible, InlineStack, RangeSlider, Select, Text, TextField, Button } from "@shopify/polaris";
import { can, CORNERS, HEADER_KINDS, PARTICLE_SHAPES, type Devices, type Pack, type PackElements, type PlanId } from "@festoon/core";
import { useState } from "react";
import { ImageUpload } from "./ImageUpload";
import { LockBadge } from "./PlanGate";

type Els = PackElements;
type Update = <K extends keyof Els>(key: K, patch: Partial<Els[K]>) => void;

const TITLES: Record<keyof Els, string> = {
  particles: "Falling particles",
  header: "Header decor",
  corners: "Corner ornaments & frame",
  hero: "Hero banner frame",
  ribbon: "Sale ribbon & countdown",
  badges: "Product badges",
  cursor: "Cursor trail",
  sound: "Ambient sound",
};

function DeviceToggles({ value, onChange }: { value: Devices; onChange(d: Devices): void }) {
  return (
    <InlineStack gap="400">
      <Checkbox label="Desktop" checked={value.desktop} onChange={(v) => onChange({ ...value, desktop: v })} />
      <Checkbox label="Mobile" checked={value.mobile} onChange={(v) => onChange({ ...value, mobile: v })} />
    </InlineStack>
  );
}

function Section({ k, pack, plan, update, children }: { k: keyof Els; pack: Pack; plan: PlanId; update: Update; children?: ReactNode }) {
  const el = pack.elements[k];
  const [open, setOpen] = useState(el.on);
  const locked = !can.useElement(plan, k);
  return (
    <Card padding="300">
      <BlockStack gap="200">
        <InlineStack align="space-between" blockAlign="center">
          <InlineStack gap="200" blockAlign="center">
            <Checkbox label={TITLES[k]} checked={el.on} onChange={(v) => { update(k, { on: v } as Partial<Els[typeof k]>); if (v) setOpen(true); }} />
            {locked && <LockBadge />}
          </InlineStack>
          {children && (
            <Button variant="plain" onClick={() => setOpen(!open)} ariaExpanded={open} ariaControls={`el-${k}`}>
              {open ? "Hide settings" : "Settings"}
            </Button>
          )}
        </InlineStack>
        {children && (
          <Collapsible id={`el-${k}`} open={open}>
            <BlockStack gap="300">{children}</BlockStack>
          </Collapsible>
        )}
      </BlockStack>
    </Card>
  );
}

export function ElementSettings({ pack, plan, onChange }: { pack: Pack; plan: PlanId; onChange(p: Pack): void }) {
  const el = pack.elements;
  const update: Update = (key, patch) => onChange({ ...pack, elements: { ...pack.elements, [key]: { ...pack.elements[key], ...patch } } });
  const slider = (label: string, value: number, set: (n: number) => void, min = 0, max = 100) => (
    <RangeSlider label={label} value={value} min={min} max={max} onChange={(v) => set(Number(v))} output />
  );

  return (
    <BlockStack gap="300">
      <Section k="particles" pack={pack} plan={plan} update={update}>
        <Select label="Shape" options={PARTICLE_SHAPES.map((s) => ({ label: s === "custom" ? "Custom image" : s[0].toUpperCase() + s.slice(1), value: s }))} value={el.particles.shape} onChange={(v) => update("particles", { shape: v as Pack["elements"]["particles"]["shape"] })} />
        {el.particles.shape === "custom" && (
          <ImageUpload label="Particle image" value={el.particles.image} onChange={(url) => update("particles", { image: url })} disabled={!can.upload(plan)} />
        )}
        {slider("Density", el.particles.density, (n) => update("particles", { density: n }))}
        {slider("Speed", el.particles.speed, (n) => update("particles", { speed: n }))}
        {slider("Size", el.particles.size, (n) => update("particles", { size: n }))}
        {slider("Wind (left ← → right)", el.particles.wind, (n) => update("particles", { wind: n }), -100, 100)}
        {slider("Opacity", el.particles.opacity, (n) => update("particles", { opacity: n }))}
        {slider("Mobile density (% of desktop)", el.particles.mobileDensity, (n) => update("particles", { mobileDensity: n }))}
        <DeviceToggles value={el.particles.devices} onChange={(d) => update("particles", { devices: d })} />
      </Section>

      <Section k="header" pack={pack} plan={plan} update={update}>
        <Select label="Type" options={HEADER_KINDS.map((k) => ({ label: { garland: "Pine garland", lights: "String lights", bunting: "Bunting", icicles: "Icicles", stockings: "Hanging stockings", vine: "Flowering vine", fans: "Patriotic fan bunting" }[k], value: k }))} value={el.header.kind} onChange={(v) => update("header", { kind: v as Pack["elements"]["header"]["kind"] })} />
        <ChoiceList title="Hang from" choices={[{ label: "Below the header", value: "header" }, { label: "Top of the page", value: "top" }]} selected={[el.header.anchor]} onChange={([v]) => update("header", { anchor: v as "header" | "top" })} />
        {slider("Size", el.header.size, (n) => update("header", { size: n }))}
        <Checkbox label="Twinkle" checked={el.header.twinkle} onChange={(v) => update("header", { twinkle: v })} helpText="Stops automatically for shoppers who prefer reduced motion." />
        <DeviceToggles value={el.header.devices} onChange={(d) => update("header", { devices: d })} />
      </Section>

      <Section k="corners" pack={pack} plan={plan} update={update}>
        <ChoiceList allowMultiple title="Corners" choices={CORNERS.map((c) => ({ label: { tl: "Top left", tr: "Top right", bl: "Bottom left", br: "Bottom right" }[c], value: c }))} selected={el.corners.positions} onChange={(v) => update("corners", { positions: v as Pack["elements"]["corners"]["positions"] })} />
        <Checkbox label="Thin page frame" checked={el.corners.frame} onChange={(v) => update("corners", { frame: v })} />
        {slider("Size", el.corners.size, (n) => update("corners", { size: n }))}
        <ImageUpload label="Custom ornament image (optional)" value={el.corners.image} onChange={(url) => update("corners", { image: url })} disabled={!can.upload(plan)} />
        <Text as="p" tone="subdued" variant="bodySm">Corners shrink or hide automatically so they never cover your cart icon, menu or add-to-cart buttons.</Text>
        <DeviceToggles value={el.corners.devices} onChange={(d) => update("corners", { devices: d })} />
      </Section>

      <Section k="hero" pack={pack} plan={plan} update={update}>
        <TextField label="Hero element (CSS selector, optional)" value={el.hero.selector} onChange={(v) => update("hero", { selector: v })} autoComplete="off" helpText="Leave empty to detect your banner automatically, or add the “Festoon hero frame” block to a section." />
        <DeviceToggles value={el.hero.devices} onChange={(d) => update("hero", { devices: d })} />
      </Section>

      <Section k="ribbon" pack={pack} plan={plan} update={update}>
        <ChoiceList title="Display" choices={[{ label: "Corner ribbon (under the header)", value: "corner" }, { label: "Floating promo bar", value: "bar" }]} selected={[el.ribbon.kind]} onChange={([v]) => update("ribbon", { kind: v as "corner" | "bar" })} />
        {el.ribbon.kind === "corner" && <Select label="Side" options={[{ label: "Right", value: "tr" }, { label: "Left", value: "tl" }]} value={el.ribbon.corner} onChange={(v) => update("ribbon", { corner: v as "tl" | "tr" })} />}
        <TextField label="Text" value={el.ribbon.text} onChange={(v) => update("ribbon", { text: v })} autoComplete="off" maxLength={80} showCharacterCount />
        <TextField label="Countdown ends" type="datetime-local" value={el.ribbon.endsAt ? toLocalInput(el.ribbon.endsAt) : ""} onChange={(v) => update("ribbon", { endsAt: v ? new Date(v).toISOString() : "" })} autoComplete="off" helpText="In your browser's timezone. Leave empty for no countdown." />
        {el.ribbon.kind === "bar" && (
          <>
            <TextField label="Discount code (adds a copy button)" value={el.ribbon.code} onChange={(v) => update("ribbon", { code: v.replace(/\s/g, "") })} autoComplete="off" maxLength={40} />
            <TextField label="Link" value={el.ribbon.link} onChange={(v) => update("ribbon", { link: v })} autoComplete="off" placeholder="/collections/sale" />
          </>
        )}
        <DeviceToggles value={el.ribbon.devices} onChange={(d) => update("ribbon", { devices: d })} />
      </Section>

      <Section k="badges" pack={pack} plan={plan} update={update}>
        <TextField label="Badge text" value={el.badges.text} onChange={(v) => update("badges", { text: v })} autoComplete="off" maxLength={40} helpText="Use {discount} to show the sale percentage, e.g. “{discount} Holiday”." />
        <Select label="Products" options={[{ label: "Products I list", value: "manual" }, { label: "Products with a tag", value: "tag" }, { label: "Products in a collection", value: "collection" }, { label: "Everything on sale (compare-at price)", value: "on-sale" }]} value={el.badges.rule.mode} onChange={(v) => update("badges", { rule: { mode: v as Pack["elements"]["badges"]["rule"]["mode"], value: "" } })} />
        {el.badges.rule.mode !== "on-sale" && (
          <TextField label={{ manual: "Product handles (comma separated)", tag: "Tag", collection: "Collection handle" }[el.badges.rule.mode]} value={el.badges.rule.value} onChange={(v) => update("badges", { rule: { ...el.badges.rule, value: v } })} autoComplete="off" />
        )}
        <Text as="p" tone="subdued" variant="bodySm">{`Matched products are resolved when you save (up to 250). Currently ${Object.keys(el.badges.items).length} product(s).`}</Text>
        <DeviceToggles value={el.badges.devices} onChange={(d) => update("badges", { devices: d })} />
      </Section>

      <Section k="cursor" pack={pack} plan={plan} update={update} />
      <Section k="sound" pack={pack} plan={plan} update={update}>
        {slider("Volume", el.sound.volume, (n) => update("sound", { volume: n }))}
        <Text as="p" tone="subdued" variant="bodySm">Never autoplays: shoppers see a small play button and choose to listen.</Text>
      </Section>
    </BlockStack>
  );
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

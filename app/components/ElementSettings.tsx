import type { ReactNode } from "react";
import { BlockStack, Card, Checkbox, ChoiceList, Collapsible, InlineStack, RangeSlider, Select, Text, TextField, Button } from "@shopify/polaris";
import { can, CORNERS, HEADER_KINDS, PARTICLE_SHAPES, repeatOf, withRepeat, type Devices, type Repeat, type Pack, type PackElements, type PlanId, type ScrollMode } from "@glintfox/core";
import { useState } from "react";
import { ImageUpload } from "./ImageUpload";
import { LockBadge } from "./PlanGate";
import { useI18n, type MsgKey } from "../i18n";

type Els = PackElements;
type Update = <K extends keyof Els>(key: K, patch: Partial<Els[K]>) => void;

function DeviceToggles({ value, onChange }: { value: Devices; onChange(d: Devices): void }) {
  const { t } = useI18n();
  return (
    <InlineStack gap="400">
      <Checkbox label={t("common.desktop")} checked={value.desktop} onChange={(v) => onChange({ ...value, desktop: v })} />
      <Checkbox label={t("common.mobile")} checked={value.mobile} onChange={(v) => onChange({ ...value, mobile: v })} />
    </InlineStack>
  );
}

function Section({ k, pack, plan, update, children }: { k: keyof Els; pack: Pack; plan: PlanId; update: Update; children?: ReactNode }) {
  const el = pack.elements[k];
  const [open, setOpen] = useState(el.on);
  const { t } = useI18n();
  const locked = !can.useElement(plan, k);
  return (
    <Card padding="300">
      <BlockStack gap="200">
        <InlineStack align="space-between" blockAlign="center">
          <InlineStack gap="200" blockAlign="center">
            <Checkbox label={t(`el.${k}` as MsgKey)} checked={el.on} onChange={(v) => { update(k, { on: v } as Partial<Els[typeof k]>); if (v) setOpen(true); }} />
            {locked && <LockBadge />}
          </InlineStack>
          {children && (
            <Button variant="plain" onClick={() => setOpen(!open)} ariaExpanded={open} ariaControls={`el-${k}`}>
              {open ? t("common.hideSettings") : t("common.settings")}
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
  const { t } = useI18n();
  const update: Update = (key, patch) => {
    const next = { ...pack.elements[key], ...patch };
    // Switching corners on with none picked: start with the matching top pair, as most stores want.
    if (key === "corners" && "on" in patch && patch.on && !pack.elements.corners.positions.length) (next as Els["corners"]).positions = ["tl", "tr"];
    onChange({ ...pack, elements: { ...pack.elements, [key]: next } });
  };
  const scroll = (key: "header" | "corners") => (
    <ChoiceList
      title={t("el.scroll")}
      choices={[
        { label: t("el.scroll.stay"), value: "stay", helpText: t("el.scroll.stayHelp") },
        { label: t("el.scroll.away"), value: "away", helpText: t("el.scroll.awayHelp") },
      ]}
      selected={[el[key].scroll]}
      onChange={([v]) => update(key, { scroll: v as ScrollMode })}
    />
  );
  const slider = (label: string, value: number, set: (n: number) => void, min = 0, max = 100) => (
    <RangeSlider label={label} value={value} min={min} max={max} onChange={(v) => set(Number(v))} output />
  );

  const ends = repeatOf(el.ribbon.endsAt);

  return (
    <BlockStack gap="300">
      <Section k="particles" pack={pack} plan={plan} update={update}>
        <Select label={t("el.shape")} options={PARTICLE_SHAPES.map((s) => ({ label: s === "custom" ? t("el.customImage") : t(`shape.${s}` as MsgKey), value: s }))} value={el.particles.shape} onChange={(v) => update("particles", { shape: v as Pack["elements"]["particles"]["shape"] })} />
        {el.particles.shape === "custom" && (
          <ImageUpload label={t("el.particleImage")} value={el.particles.image} onChange={(url) => update("particles", { image: url })} disabled={!can.upload(plan)} />
        )}
        {slider(t("el.density"), el.particles.density, (n) => update("particles", { density: n }))}
        {slider(t("el.speed"), el.particles.speed, (n) => update("particles", { speed: n }))}
        {slider(t("el.size"), el.particles.size, (n) => update("particles", { size: n }))}
        {slider(t("el.wind"), el.particles.wind, (n) => update("particles", { wind: n }), -100, 100)}
        {slider(t("el.opacity"), el.particles.opacity, (n) => update("particles", { opacity: n }))}
        {slider(t("el.mobileDensity"), el.particles.mobileDensity, (n) => update("particles", { mobileDensity: n }))}
        <DeviceToggles value={el.particles.devices} onChange={(d) => update("particles", { devices: d })} />
      </Section>

      <Section k="header" pack={pack} plan={plan} update={update}>
        <Select label={t("el.type")} options={HEADER_KINDS.map((k) => ({ label: t(`header.${k}` as MsgKey), value: k }))} value={el.header.kind} onChange={(v) => update("header", { kind: v as Pack["elements"]["header"]["kind"] })} />
        <ChoiceList title={t("el.hangFrom")} choices={[{ label: t("el.belowHeader"), value: "header" }, { label: t("el.topOfPage"), value: "top" }]} selected={[el.header.anchor]} onChange={([v]) => update("header", { anchor: v as "header" | "top" })} />
        {slider(t("el.size"), el.header.size, (n) => update("header", { size: n }))}
        {scroll("header")}
        <Checkbox label={t("el.twinkle")} checked={el.header.twinkle} onChange={(v) => update("header", { twinkle: v })} helpText={t("el.twinkleHelp")} />
        <DeviceToggles value={el.header.devices} onChange={(d) => update("header", { devices: d })} />
      </Section>

      <Section k="corners" pack={pack} plan={plan} update={update}>
        <ChoiceList allowMultiple title={t("el.corners.title")} choices={CORNERS.map((c) => ({ label: t(`corner.${c}` as MsgKey), value: c }))} selected={el.corners.positions} onChange={(v) => update("corners", { positions: v as Pack["elements"]["corners"]["positions"] })} />
        <Checkbox label={t("el.frame")} checked={el.corners.frame} onChange={(v) => update("corners", { frame: v })} />
        {slider(t("el.size"), el.corners.size, (n) => update("corners", { size: n }))}
        {scroll("corners")}
        <ImageUpload label={t("el.cornerImage")} value={el.corners.image} onChange={(url) => update("corners", { image: url })} disabled={!can.upload(plan)} />
        <Text as="p" tone="subdued" variant="bodySm">{t("el.cornersHelp")}</Text>
        <DeviceToggles value={el.corners.devices} onChange={(d) => update("corners", { devices: d })} />
      </Section>

      <Section k="hero" pack={pack} plan={plan} update={update}>
        <TextField label={t("el.heroSelector")} value={el.hero.selector} onChange={(v) => update("hero", { selector: v })} autoComplete="off" helpText={t("el.heroHelp")} />
        <DeviceToggles value={el.hero.devices} onChange={(d) => update("hero", { devices: d })} />
      </Section>

      <Section k="ribbon" pack={pack} plan={plan} update={update}>
        <ChoiceList title={t("el.display")} choices={[{ label: t("el.cornerRibbon"), value: "corner" }, { label: t("el.promoBar"), value: "bar" }]} selected={[el.ribbon.kind]} onChange={([v]) => update("ribbon", { kind: v as "corner" | "bar" })} />
        {el.ribbon.kind === "corner" && <Select label={t("el.side")} options={[{ label: t("el.right"), value: "tr" }, { label: t("el.left"), value: "tl" }]} value={el.ribbon.corner} onChange={(v) => update("ribbon", { corner: v as "tl" | "tr" })} />}
        <TextField label={t("el.text")} value={el.ribbon.text} onChange={(v) => update("ribbon", { text: v })} autoComplete="off" maxLength={80} showCharacterCount />
        <TextField label={t("el.countdownEnds")} type="datetime-local" value={ends.at ? toLocalInput(ends.at) : ""} onChange={(v) => update("ribbon", { endsAt: v ? withRepeat(new Date(v).toISOString(), ends.every) : "" })} autoComplete="off" helpText={t("el.countdownHelp")} />
        {ends.at && (
          <Select
            label={t("el.countdownRepeat")}
            options={(["none", "daily", "weekly"] as Repeat[]).map((r) => ({ label: t(`el.repeat.${r}` as MsgKey), value: r }))}
            value={ends.every}
            onChange={(v) => update("ribbon", { endsAt: withRepeat(ends.at, v as Repeat) })}
            helpText={t("el.repeatHelp")}
          />
        )}
        {el.ribbon.kind === "bar" && (
          <>
            <TextField label={t("el.code")} value={el.ribbon.code} onChange={(v) => update("ribbon", { code: v.replace(/\s/g, "") })} autoComplete="off" maxLength={40} />
            <TextField label={t("el.link")} value={el.ribbon.link} onChange={(v) => update("ribbon", { link: v })} autoComplete="off" placeholder="/collections/sale" />
          </>
        )}
        <DeviceToggles value={el.ribbon.devices} onChange={(d) => update("ribbon", { devices: d })} />
      </Section>

      <Section k="badges" pack={pack} plan={plan} update={update}>
        <TextField label={t("el.badgeText")} value={el.badges.text} onChange={(v) => update("badges", { text: v })} autoComplete="off" maxLength={40} helpText={t("el.badgeHelp")} />
        <Select label={t("el.products")} options={[{ label: t("rule.manual"), value: "manual" }, { label: t("rule.tag"), value: "tag" }, { label: t("rule.collection"), value: "collection" }, { label: t("rule.onSale"), value: "on-sale" }]} value={el.badges.rule.mode} onChange={(v) => update("badges", { rule: { mode: v as Pack["elements"]["badges"]["rule"]["mode"], value: "" } })} />
        {el.badges.rule.mode !== "on-sale" && (
          <TextField label={t(({ manual: "rule.manualValue", tag: "rule.tagValue", collection: "rule.collectionValue" } as const)[el.badges.rule.mode])} value={el.badges.rule.value} onChange={(v) => update("badges", { rule: { ...el.badges.rule, value: v } })} autoComplete="off" />
        )}
        <Text as="p" tone="subdued" variant="bodySm">{t("el.badgeCount", { count: Object.keys(el.badges.items).length })}</Text>
        <DeviceToggles value={el.badges.devices} onChange={(d) => update("badges", { devices: d })} />
      </Section>

      <Section k="cursor" pack={pack} plan={plan} update={update} />
      <Section k="sound" pack={pack} plan={plan} update={update}>
        {slider(t("el.volume"), el.sound.volume, (n) => update("sound", { volume: n }))}
        <Text as="p" tone="subdued" variant="bodySm">{t("el.soundHelp")}</Text>
      </Section>
    </BlockStack>
  );
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

import { useEffect, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { Banner, BlockStack, Button, Card, Checkbox, ChoiceList, InlineStack, Layout, Page, Select, Text } from "@shopify/polaris";
import { embedDeepLink, LANG_NAMES, LANGS, type A11ySettings, type PerfMode } from "@glintfox/core";
import { authenticate } from "../shopify.server";
import { loadShop, updateConfig } from "../lib/shop.server";
import { getBilling } from "../lib/billing.server";
import { getThemeInfo } from "../lib/theme.server";
import { publish } from "../lib/publish.server";
import { useI18n } from "../i18n";
import { Mascot } from "../components/Brand";
import { LegalLinks, PolicySnippet } from "../components/LegalLinks";
import { resolveLang, setAdminLang } from "../i18n/lang.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const [{ config, publishedAt }, billing, theme] = await Promise.all([loadShop(session.shop), getBilling(admin), getThemeInfo(admin)]);
  const { pref } = await resolveLang(request, session.shop);
  return {
    settings: { enabled: config.enabled, perf: config.perf, a11y: config.a11y, poweredBy: config.poweredBy, lang: pref as string },
    plan: billing.plan,
    theme: { name: theme.name, embedEnabled: theme.embedEnabled },
    deepLink: embedDeepLink(session.shop, process.env.SHOPIFY_API_KEY || ""),
    publishedAt: publishedAt?.toISOString() ?? null,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const body = (await request.json()) as { enabled?: boolean; perf?: PerfMode; a11y?: Partial<A11ySettings>; poweredBy?: boolean; lang?: string };
  if (typeof body.lang === "string") await setAdminLang(session.shop, body.lang);
  await updateConfig(session.shop, (c) => {
    if (typeof body.enabled === "boolean") c.enabled = body.enabled;
    if (body.perf) c.perf = body.perf;
    if (body.a11y) c.a11y = { ...c.a11y, ...body.a11y };
    if (typeof body.poweredBy === "boolean") c.poweredBy = body.poweredBy;
  });
  const result = await publish(admin, session.shop);
  return { ok: true, changed: result.changed };
};

export default function Settings() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const [s, setS] = useState(data.settings);
  useEffect(() => setS(data.settings), [data.settings]);
  const dirty = JSON.stringify(s) !== JSON.stringify(data.settings);
  const save = () => fetcher.submit(s as never, { method: "post", encType: "application/json" });
  const { t, dateTime } = useI18n();
  const embed = data.theme.name
    ? t(data.theme.embedEnabled ? "settings.embedOnTheme" : "settings.embedOffTheme", { theme: data.theme.name })
    : t(data.theme.embedEnabled ? "settings.embedOn" : "settings.embedOff");

  return (
    <Page title={t("settings.title")} backAction={{ url: "/app" }} primaryAction={{ content: t("common.save"), disabled: !dirty, loading: fetcher.state !== "idle", onAction: save }}>
      <Layout>
        <Layout.AnnotatedSection title={t("settings.decorations")} description={t("settings.decorationsHelp")}>
          <Card>
            <BlockStack gap="300">
              <Checkbox label={t("settings.show")} checked={s.enabled} onChange={(v) => setS({ ...s, enabled: v })} />
              <InlineStack gap="200" blockAlign="center">
                <Text as="span" tone={data.theme.embedEnabled ? "success" : "caution"}>
                  {embed}
                </Text>
                <Button variant="plain" url={data.deepLink} target="_blank">{t("common.openThemeEditor")}</Button>
              </InlineStack>
              <Text as="p" tone="subdued">{t("settings.embedNote")}</Text>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("settings.language")} description={t("settings.languageHelp")}>
          <Card>
            <Select
              label={t("settings.languageLabel")}
              options={[{ label: t("settings.languageAuto"), value: "auto" }, ...LANGS.map((l) => ({ label: LANG_NAMES[l], value: l }))]}
              value={s.lang}
              onChange={(v) => setS({ ...s, lang: v })}
            />
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("settings.performance")} description={t("settings.performanceHelp")}>
          <Card>
            <ChoiceList
              title={t("settings.budget")}
              selected={[s.perf]}
              onChange={([v]) => setS({ ...s, perf: v as PerfMode })}
              choices={[
                { label: t("settings.auto"), value: "auto", helpText: t("settings.autoHelp") },
                { label: t("settings.saver"), value: "saver", helpText: t("settings.saverHelp") },
                { label: t("settings.full"), value: "full", helpText: t("settings.fullHelp") },
              ]}
            />
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("settings.a11y")} description={t("settings.a11yHelp")}>
          <Card>
            <BlockStack gap="300">
              <Checkbox label={t("settings.pause")} helpText={t("settings.pauseHelp")} checked={s.a11y.pauseControl} onChange={(v) => setS({ ...s, a11y: { ...s.a11y, pauseControl: v } })} />
              <Checkbox label={t("settings.textSafe")} helpText={t("settings.textSafeHelp")} checked={s.a11y.textSafe} onChange={(v) => setS({ ...s, a11y: { ...s.a11y, textSafe: v } })} />
              <Checkbox label={t("settings.static")} helpText={t("settings.staticHelp")} checked={s.a11y.motion === "always-static"} onChange={(v) => setS({ ...s, a11y: { ...s.a11y, motion: v ? "always-static" : "respect" } })} />
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("settings.credit")} description={t("settings.creditHelp")}>
          <Card>
            <InlineStack align="space-between" blockAlign="center" gap="400" wrap={false}>
              <Checkbox label={t("settings.creditShow")} checked={s.poweredBy} onChange={(v) => setS({ ...s, poweredBy: v })} />
              {/* The fox brightens and hops when the credit is on: a small thank-you. */}
              <Mascot width={80} className={`gf-credit-mascot gf-hide-narrow${s.poweredBy ? " is-on" : ""}`} />
            </InlineStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("legal.title")} description={t("legal.help")}>
          <Card>
            <BlockStack gap="400">
              <LegalLinks />
              <PolicySnippet />
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("settings.uninstall")} description={t("settings.uninstallHelp")}>
          <Card>
            <Text as="p">{t("settings.uninstallBody")}</Text>
          </Card>
        </Layout.AnnotatedSection>

        {fetcher.data?.ok && !dirty && (
          <Layout.Section>
            <Banner tone="success" onDismiss={() => undefined}>{t(fetcher.data.changed ? "settings.savedPublished" : "settings.saved")}</Banner>
          </Layout.Section>
        )}
        {data.publishedAt && (
          <Layout.Section>
            <Text as="p" tone="subdued">{t("common.lastPublished", { date: dateTime(Date.parse(data.publishedAt)) })}</Text>
          </Layout.Section>
        )}
      </Layout>
    </Page>
  );
}

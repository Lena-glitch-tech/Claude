import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import { BlockStack, Box, Button, Card, EmptyState, InlineStack, Layout, Page, Text, Badge, Banner, List, Icon } from "@shopify/polaris";
import { CheckCircleIcon } from "@shopify/polaris-icons";
import { DATED_OCCASIONS, daysLeft, embedDeepLink, nextOccasionWindow, resolveActivePack, upcomingOccurrences } from "@glintfox/core";
import { authenticate } from "../shopify.server";
import { loadShop, updateConfig } from "../lib/shop.server";
import { getBilling } from "../lib/billing.server";
import { getThemeInfo } from "../lib/theme.server";
import { publish } from "../lib/publish.server";
import { PackPreview } from "../components/PackPreview";
import { PlanBadge, UpgradeBanner } from "../components/PlanGate";
import { useI18n } from "../i18n";
import { LegalLinks } from "../components/LegalLinks";
import { Mascot, MASCOT_SRC } from "../components/Brand";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const [{ config, publishedAt }, billing, theme] = await Promise.all([loadShop(session.shop), getBilling(admin), getThemeInfo(admin)]);
  const now = Date.now();
  const active = resolveActivePack({ ...config, enabled: true }, now);
  const next = upcomingOccurrences(config.schedule, now, 3).filter((o) => o.start > now);
  return {
    config,
    plan: billing.plan,
    daysLeft: daysLeft(billing, now),
    theme: { name: theme.name, embedEnabled: theme.embedEnabled },
    deepLink: embedDeepLink(session.shop, process.env.SHOPIFY_API_KEY || ""),
    active: active ? { pack: active.pack, source: active.source } : null,
    next: next.map((o) => ({ id: o.entry.id, packId: o.entry.packId, start: o.start })),
    occasions: DATED_OCCASIONS.map((o) => ({ o, win: nextOccasionWindow(o, now, config.tz) }))
      .filter((x) => x.win)
      .sort((a, b) => (a.win!.start < b.win!.start ? -1 : 1))
      .slice(0, 4)
      .map((x) => ({ o: x.o, start: x.win!.start })),
    publishedAt: publishedAt?.toISOString() ?? null,
    shop: session.shop,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const form = await request.formData();
  if (form.get("intent") === "toggle") {
    await updateConfig(session.shop, (c) => {
      c.enabled = form.get("enabled") === "true";
    });
  }
  const result = await publish(admin, session.shop);
  return { ok: true, issues: result.issues };
};

export default function Dashboard() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const navigate = useNavigate();
  const { t, occ, date, dateTime } = useI18n();
  const { config, theme, active } = data;
  const enabled = fetcher.formData ? fetcher.formData.get("enabled") === "true" : config.enabled;
  const hasPack = config.packs.length > 0;
  const steps = [
    { done: hasPack, title: t("home.step.pack"), action: <Button url="/app/gallery">{t("home.openGallery")}</Button> },
    { done: theme.embedEnabled, title: t("home.step.embed"), action: <Button url={data.deepLink} target="_blank">{t("common.openThemeEditor")}</Button> },
    { done: enabled && hasPack, title: t("home.step.publish"), action: <Button variant="primary" onClick={() => fetcher.submit({ intent: "toggle", enabled: "true" }, { method: "post" })}>{t("home.publish")}</Button> },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const packName = (id: string) => config.packs.find((p) => p.id === id)?.name ?? id;

  return (
    <Page title="Glintfox" titleMetadata={<PlanBadge plan={data.plan} daysLeft={data.daysLeft} />}>
      <Layout>
        {fetcher.data?.issues?.length ? (
          <Layout.Section>
            <UpgradeBanner issues={fetcher.data.issues} />
          </Layout.Section>
        ) : null}
        {doneCount < steps.length && (
          <Layout.Section>
            <Card>
              <InlineStack gap="400" wrap={false} blockAlign="center">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <BlockStack gap="300">
                    <InlineStack align="space-between">
                      <Text as="h2" variant="headingMd">{t("home.setup")}</Text>
                      <Text as="span" tone="subdued">{t("home.setupProgress", { done: doneCount, total: steps.length })}</Text>
                    </InlineStack>
                    {steps.map((s, i) => (
                      <InlineStack key={s.title} align="space-between" blockAlign="center" gap="300">
                        <InlineStack gap="200" blockAlign="center">
                          {s.done ? <Icon source={CheckCircleIcon} tone="success" /> : <Badge>{String(i + 1)}</Badge>}
                          <Text as="span" tone={s.done ? "subdued" : undefined}>{s.title}</Text>
                        </InlineStack>
                        {!s.done && s.action}
                      </InlineStack>
                    ))}
                    {!theme.embedEnabled && (
                      <Text as="p" tone="subdued">
                        {t("home.embedExplain")}
                      </Text>
                    )}
                  </BlockStack>
                </div>
                <Mascot width={132} className="gf-setup-mascot gf-hide-narrow" />
              </InlineStack>
            </Card>
          </Layout.Section>
        )}
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <InlineStack align="space-between" blockAlign="center">
                <BlockStack gap="100">
                  <Text as="h2" variant="headingMd">{t(enabled ? "home.statusOn" : "home.statusOff")}</Text>
                  <Text as="p" tone="subdued">
                    {active ? t(active.source === "schedule" ? "home.scheduled" : "home.showing", { name: active.pack.name }) : t("home.noActive")}
                  </Text>
                </BlockStack>
                <Button
                  variant={enabled ? "secondary" : "primary"}
                  tone={enabled ? "critical" : undefined}
                  loading={fetcher.state !== "idle"}
                  onClick={() => fetcher.submit({ intent: "toggle", enabled: String(!enabled) }, { method: "post" })}
                  accessibilityLabel={t(enabled ? "home.turnOffLabel" : "home.turnOnLabel")}
                >
                  {t(enabled ? "home.turnOff" : "home.turnOn")}
                </Button>
              </InlineStack>
              {active ? (
                <>
                  <PackPreview pack={active.pack} height={260} />
                  <InlineStack gap="200">
                    <Button onClick={() => navigate(`/app/packs/${active.pack.id}`)}>{t("home.editPack")}</Button>
                    <Button url={`https://${data.shop}/?glintfox_preview=${active.pack.id}`} target="_blank">{t("common.viewOnStore")}</Button>
                  </InlineStack>
                </>
              ) : (
                <EmptyState image={MASCOT_SRC} action={{ content: t("home.choosePack"), url: "/app/gallery" }} />
              )}
              {!theme.embedEnabled && enabled && (
                <Banner tone="warning" title={t("home.embedOffTitle")} action={{ content: t("home.embedOffAction"), url: data.deepLink, target: "_blank" }}>
                  {theme.name ? t("home.embedOffBodyTheme", { theme: theme.name }) : t("home.embedOffBody")}
                </Banner>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>
        <Layout.Section variant="oneThird">
          <BlockStack gap="400">
            <Card>
              <BlockStack gap="200">
                <Text as="h2" variant="headingMd">{t("home.comingUp")}</Text>
                {data.next.length ? (
                  <List>
                    {data.next.map((n) => (
                      <List.Item key={n.id}>
                        {packName(n.packId)} — {date(n.start)}
                      </List.Item>
                    ))}
                  </List>
                ) : (
                  <Text as="p" tone="subdued">{t("home.nothingScheduled")}</Text>
                )}
                <Button url="/app/schedule">{t("home.openSchedule")}</Button>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="200">
                <Text as="h2" variant="headingMd">{t("home.upcoming")}</Text>
                <List>
                  {data.occasions.map((o) => (
                    <List.Item key={o.o}>
                      {t("home.from", { label: occ(o.o), date: date(Date.parse(o.start + ":00Z"), { month: "short", day: "numeric", timeZone: "UTC" }) })}
                    </List.Item>
                  ))}
                </List>
                <Button url="/app/gallery">{t("home.browse")}</Button>
              </BlockStack>
            </Card>
            {data.publishedAt && (
              <Text as="p" tone="subdued" variant="bodySm">
                {t("common.lastPublished", { date: dateTime(Date.parse(data.publishedAt)) })}
              </Text>
            )}
          </BlockStack>
        </Layout.Section>
        <Layout.Section>
          <Box paddingBlockStart="400">
            <InlineStack align="center">
              <LegalLinks only={["privacy", "terms", "accessibility", "promotions"]} />
            </InlineStack>
          </Box>
        </Layout.Section>
      </Layout>
    </Page>
  );
}


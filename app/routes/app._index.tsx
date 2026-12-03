import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData, useNavigate } from "@remix-run/react";
import { BlockStack, Box, Button, Card, InlineStack, Layout, Page, Text, Badge, Banner, List, Icon } from "@shopify/polaris";
import { CheckCircleIcon } from "@shopify/polaris-icons";
import { DATED_OCCASIONS, daysLeft, embedDeepLink, nextOccasionWindow, OCCASION_META, resolveActivePack, upcomingOccurrences } from "@festoon/core";
import { authenticate } from "../shopify.server";
import { loadShop, updateConfig } from "../lib/shop.server";
import { getBilling } from "../lib/billing.server";
import { getThemeInfo } from "../lib/theme.server";
import { publish } from "../lib/publish.server";
import { PackPreview } from "../components/PackPreview";
import { PlanBadge, UpgradeBanner } from "../components/PlanGate";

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
      .map((x) => ({ label: OCCASION_META[x.o].label, start: x.win!.start })),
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
  return { ok: true, violations: result.violations };
};

export default function Dashboard() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const navigate = useNavigate();
  const { config, theme, active } = data;
  const enabled = fetcher.formData ? fetcher.formData.get("enabled") === "true" : config.enabled;
  const hasPack = config.packs.length > 0;
  const steps = [
    { done: hasPack, title: "Pick a decoration pack", action: <Button url="/app/gallery">Open gallery</Button> },
    { done: theme.embedEnabled, title: "Turn on the Festoon app embed in your theme", action: <Button url={data.deepLink} target="_blank">Open theme editor</Button> },
    { done: enabled && hasPack, title: "Publish decorations", action: <Button variant="primary" onClick={() => fetcher.submit({ intent: "toggle", enabled: "true" }, { method: "post" })}>Publish</Button> },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const packName = (id: string) => config.packs.find((p) => p.id === id)?.name ?? id;

  return (
    <Page title="Festoon" titleMetadata={<PlanBadge plan={data.plan} daysLeft={data.daysLeft} />}>
      <Layout>
        {fetcher.data?.violations?.length ? (
          <Layout.Section>
            <UpgradeBanner violations={fetcher.data.violations} />
          </Layout.Section>
        ) : null}
        {doneCount < steps.length && (
          <Layout.Section>
            <Card>
              <BlockStack gap="300">
                <InlineStack align="space-between">
                  <Text as="h2" variant="headingMd">Get set up</Text>
                  <Text as="span" tone="subdued">{`${doneCount} of ${steps.length} done`}</Text>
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
                    The app embed is how Festoon appears on your store. Turning it off, or uninstalling Festoon, removes every decoration instantly — no theme code is ever changed.
                  </Text>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>
        )}
        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <InlineStack align="space-between" blockAlign="center">
                <BlockStack gap="100">
                  <Text as="h2" variant="headingMd">Decorations are {enabled ? "on" : "off"}</Text>
                  <Text as="p" tone="subdued">
                    {active ? `${active.source === "schedule" ? "Scheduled" : "Showing"}: ${active.pack.name}` : "No pack is active right now."}
                  </Text>
                </BlockStack>
                <Button
                  variant={enabled ? "secondary" : "primary"}
                  tone={enabled ? "critical" : undefined}
                  loading={fetcher.state !== "idle"}
                  onClick={() => fetcher.submit({ intent: "toggle", enabled: String(!enabled) }, { method: "post" })}
                  accessibilityLabel={enabled ? "Turn decorations off" : "Turn decorations on"}
                >
                  {enabled ? "Turn off" : "Turn on"}
                </Button>
              </InlineStack>
              {active ? (
                <>
                  <PackPreview pack={active.pack} height={260} />
                  <InlineStack gap="200">
                    <Button onClick={() => navigate(`/app/packs/${active.pack.id}`)}>Edit pack</Button>
                    <Button url={`https://${data.shop}/?festoon_preview=${active.pack.id}`} target="_blank">View on store</Button>
                  </InlineStack>
                </>
              ) : (
                <Box paddingBlock="400">
                  <Button url="/app/gallery" variant="primary">Choose a pack</Button>
                </Box>
              )}
              {!theme.embedEnabled && enabled && (
                <Banner tone="warning" title="The app embed is off in your live theme" action={{ content: "Turn it on", url: data.deepLink, target: "_blank" }}>
                  Shoppers won't see decorations until it's on{theme.name ? ` in “${theme.name}”` : ""}.
                </Banner>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>
        <Layout.Section variant="oneThird">
          <BlockStack gap="400">
            <Card>
              <BlockStack gap="200">
                <Text as="h2" variant="headingMd">Coming up</Text>
                {data.next.length ? (
                  <List>
                    {data.next.map((n) => (
                      <List.Item key={n.id}>
                        {packName(n.packId)} — {new Date(n.start).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                      </List.Item>
                    ))}
                  </List>
                ) : (
                  <Text as="p" tone="subdued">Nothing scheduled. Queue the whole year in one click.</Text>
                )}
                <Button url="/app/schedule">Open schedule</Button>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="200">
                <Text as="h2" variant="headingMd">Upcoming occasions</Text>
                <List>
                  {data.occasions.map((o) => (
                    <List.Item key={o.label}>
                      {o.label} — from {new Date(o.start + ":00Z").toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" })}
                    </List.Item>
                  ))}
                </List>
                <Button url="/app/gallery">Browse packs</Button>
              </BlockStack>
            </Card>
            {data.publishedAt && (
              <Text as="p" tone="subdued" variant="bodySm">
                Last published {new Date(data.publishedAt).toLocaleString()}
              </Text>
            )}
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}


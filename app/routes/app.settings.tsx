import { useEffect, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { Banner, BlockStack, Button, Card, Checkbox, ChoiceList, InlineStack, Layout, Page, Text } from "@shopify/polaris";
import { can, embedDeepLink, type A11ySettings, type PerfMode } from "@festoon/core";
import { authenticate } from "../shopify.server";
import { loadShop, updateConfig } from "../lib/shop.server";
import { getBilling } from "../lib/billing.server";
import { getThemeInfo } from "../lib/theme.server";
import { publish } from "../lib/publish.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const [{ config, publishedAt }, billing, theme] = await Promise.all([loadShop(session.shop), getBilling(admin), getThemeInfo(admin)]);
  return {
    settings: { enabled: config.enabled, perf: config.perf, a11y: config.a11y, poweredBy: config.poweredBy },
    plan: billing.plan,
    theme: { name: theme.name, embedEnabled: theme.embedEnabled },
    deepLink: embedDeepLink(session.shop, process.env.SHOPIFY_API_KEY || ""),
    publishedAt: publishedAt?.toISOString() ?? null,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const body = (await request.json()) as { enabled?: boolean; perf?: PerfMode; a11y?: Partial<A11ySettings>; poweredBy?: boolean };
  const billing = await getBilling(admin);
  await updateConfig(session.shop, (c) => {
    if (typeof body.enabled === "boolean") c.enabled = body.enabled;
    if (body.perf) c.perf = body.perf;
    if (body.a11y) c.a11y = { ...c.a11y, ...body.a11y };
    if (typeof body.poweredBy === "boolean") c.poweredBy = can.hidePoweredBy(billing.plan) ? body.poweredBy : true;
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

  return (
    <Page title="Settings" backAction={{ url: "/app" }} primaryAction={{ content: "Save", disabled: !dirty, loading: fetcher.state !== "idle", onAction: save }}>
      <Layout>
        <Layout.AnnotatedSection title="Decorations" description="The master switch. Turning it off removes every decoration from your storefront within a minute — nothing in your theme changes.">
          <Card>
            <BlockStack gap="300">
              <Checkbox label="Show decorations on my store" checked={s.enabled} onChange={(v) => setS({ ...s, enabled: v })} />
              <InlineStack gap="200" blockAlign="center">
                <Text as="span" tone={data.theme.embedEnabled ? "success" : "caution"}>
                  App embed {data.theme.embedEnabled ? "is on" : "is off"}{data.theme.name ? ` in “${data.theme.name}”` : ""}.
                </Text>
                <Button variant="plain" url={data.deepLink} target="_blank">Open theme editor</Button>
              </InlineStack>
              <Text as="p" tone="subdued">The app embed also has its own on/off switch in the theme editor, so you can preview themes without decorations.</Text>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title="Performance" description="Festoon loads after your page is interactive, pauses when the tab is hidden and automatically reduces particles on slow devices.">
          <Card>
            <ChoiceList
              title="Animation budget"
              selected={[s.perf]}
              onChange={([v]) => setS({ ...s, perf: v as PerfMode })}
              choices={[
                { label: "Automatic (recommended)", value: "auto", helpText: "Scales particle count to each shopper's device and frame rate." },
                { label: "Battery saver", value: "saver", helpText: "Fewer particles everywhere; static decor on low-end phones." },
                { label: "Full", value: "full", helpText: "Always the full effect on capable devices. Frame-rate protection still applies." },
              ]}
            />
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title="Accessibility" description="Shoppers who ask their device for reduced motion always get still decorations. These options go further.">
          <Card>
            <BlockStack gap="300">
              <Checkbox label="Show a pause button while anything moves" helpText="Recommended. Lets every shopper stop animations (WCAG 2.2.2)." checked={s.a11y.pauseControl} onChange={(v) => setS({ ...s, a11y: { ...s.a11y, pauseControl: v } })} />
              <Checkbox label="Keep text clear" helpText="Particles fade out over headings, buttons and navigation so text stays readable." checked={s.a11y.textSafe} onChange={(v) => setS({ ...s, a11y: { ...s.a11y, textSafe: v } })} />
              <Checkbox label="Never animate" helpText="Show decorations as still images for everyone." checked={s.a11y.motion === "always-static"} onChange={(v) => setS({ ...s, a11y: { ...s.a11y, motion: v ? "always-static" : "respect" } })} />
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title="Credit" description="A small “Decorations by Festoon” link in the corner.">
          <Card>
            <BlockStack gap="200">
              <Checkbox label="Show “Decorations by Festoon”" checked={s.poweredBy} disabled={!can.hidePoweredBy(data.plan)} onChange={(v) => setS({ ...s, poweredBy: v })} />
              {!can.hidePoweredBy(data.plan) && <Text as="p" tone="subdued">Paid plans can hide the credit. <Button variant="plain" url="/app/billing">See plans</Button></Text>}
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title="Uninstalling" description="What happens to your store when you remove Festoon.">
          <Card>
            <Text as="p">Festoon never edits theme files. Uninstalling removes the app embed and its blocks automatically, Shopify deletes the app's metafields, and we delete your settings and uploads from our servers within 48 hours.</Text>
          </Card>
        </Layout.AnnotatedSection>

        {fetcher.data?.ok && !dirty && (
          <Layout.Section>
            <Banner tone="success" onDismiss={() => undefined}>Saved{fetcher.data.changed ? " and published to your store" : ""}.</Banner>
          </Layout.Section>
        )}
        {data.publishedAt && (
          <Layout.Section>
            <Text as="p" tone="subdued">Last published {new Date(data.publishedAt).toLocaleString()}.</Text>
          </Layout.Section>
        )}
      </Layout>
    </Page>
  );
}

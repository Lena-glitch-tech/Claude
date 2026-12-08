import type { LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { AppProvider as PolarisAppProvider, BlockStack, Button, Card, InlineStack, Page, Text } from "@shopify/polaris";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import { langFromAcceptLanguage } from "@glintfox/core";
import { login } from "../../shopify.server";
import { messagesFor, polarisFor } from "../../i18n/lang.server";
import { appStoreUrl } from "../../lib/app-store";
import { Logo } from "../../components/Brand";

export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

/**
 * Reached only when the app is opened outside Shopify (no ?shop=). App Store rules
 * forbid asking merchants to type their store address, so instead of a shop-domain
 * form this page points them to the App Store listing and their Shopify admin.
 */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  // With ?shop=… this throws the redirect into Shopify's OAuth flow.
  await login(request);
  const lang = langFromAcceptLanguage(request.headers.get("accept-language")) ?? "en";
  const m = messagesFor(lang);
  return {
    polarisTranslations: polarisFor(lang),
    appStoreUrl: appStoreUrl(),
    text: { title: m["login.title"], body: m["login.body"], store: m["login.store"], admin: m["login.admin"] },
  };
};

export default function Auth() {
  const { polarisTranslations, appStoreUrl: storeUrl, text } = useLoaderData<typeof loader>();
  return (
    <PolarisAppProvider i18n={polarisTranslations}>
      <Page narrowWidth>
        <div style={{ display: "flex", justifyContent: "center", padding: "32px 0 24px" }}>
          <Logo width={180} />
        </div>
        <Card>
          <BlockStack gap="400">
            <Text variant="headingMd" as="h1">{text.title}</Text>
            <Text as="p">{text.body}</Text>
            <InlineStack gap="300">
              <Button variant="primary" url={storeUrl}>{text.store}</Button>
              <Button url="https://admin.shopify.com">{text.admin}</Button>
            </InlineStack>
          </BlockStack>
        </Card>
      </Page>
    </PolarisAppProvider>
  );
}

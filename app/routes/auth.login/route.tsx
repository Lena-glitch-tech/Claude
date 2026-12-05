import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { Form, useActionData, useLoaderData } from "@remix-run/react";
import { AppProvider as PolarisAppProvider, Button, Card, FormLayout, Page, Text, TextField } from "@shopify/polaris";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import { LoginErrorType } from "@shopify/shopify-app-remix/server";
import { langFromAcceptLanguage } from "@glintfox/core";
import { login } from "../../shopify.server";
import { messagesFor, polarisFor } from "../../i18n/lang.server";
import type { Messages } from "../../i18n/en";
import { Logo } from "../../components/Brand";

export const links = () => [{ rel: "stylesheet", href: polarisStyles }];

function errorMessage(loginErrors: { shop?: LoginErrorType } | null, m: Messages) {
  if (loginErrors?.shop === LoginErrorType.MissingShop) return m["login.missing"];
  if (loginErrors?.shop === LoginErrorType.InvalidShop) return m["login.invalid"];
  return undefined;
}

const langOfRequest = (request: Request) => langFromAcceptLanguage(request.headers.get("accept-language")) ?? "en";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const lang = langOfRequest(request);
  const m = messagesFor(lang);
  return { error: errorMessage(await login(request), m), polarisTranslations: polarisFor(lang), text: { title: m["login.title"], shop: m["login.shop"], submit: m["login.submit"] } };
};
export const action = async ({ request }: ActionFunctionArgs) => ({ error: errorMessage(await login(request), messagesFor(langOfRequest(request))) });

export default function Auth() {
  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const [shop, setShop] = useState("");
  const error = actionData?.error ?? loaderData.error;
  return (
    <PolarisAppProvider i18n={loaderData.polarisTranslations}>
      <Page narrowWidth>
        <div style={{ display: "flex", justifyContent: "center", padding: "32px 0 24px" }}>
          <Logo width={180} />
        </div>
        <Card>
          <Form method="post">
            <FormLayout>
              <Text variant="headingMd" as="h2">{loaderData.text.title}</Text>
              <TextField type="text" name="shop" label={loaderData.text.shop} helpText="example.myshopify.com" value={shop} onChange={setShop} autoComplete="on" error={error} />
              <Button submit>{loaderData.text.submit}</Button>
            </FormLayout>
          </Form>
        </Card>
      </Page>
    </PolarisAppProvider>
  );
}

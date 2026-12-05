import { json, type HeadersFunction, type LoaderFunctionArgs } from "@remix-run/node";
import { isRouteErrorResponse, Link, Outlet, useLoaderData, useRouteError } from "@remix-run/react";
import { boundary } from "@shopify/shopify-app-remix/server";
import { AppProvider } from "@shopify/shopify-app-remix/react";
import { NavMenu } from "@shopify/app-bridge-react";
import polarisStyles from "@shopify/polaris/build/esm/styles.css?url";
import adminStyles from "../styles/admin.css?url";
import { Mascot } from "../components/Brand";
import { authenticate } from "../shopify.server";
import { I18nProvider, useI18n } from "../i18n";
import { messagesFor, polarisFor, resolveLang } from "../i18n/lang.server";

export const links = () => [
  { rel: "stylesheet", href: polarisStyles },
  { rel: "stylesheet", href: adminStyles },
];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const { lang, cookie } = await resolveLang(request, session.shop);
  return json(
    { apiKey: process.env.SHOPIFY_API_KEY || "", lang, messages: messagesFor(lang), polaris: polarisFor(lang) },
    cookie ? { headers: { "Set-Cookie": cookie } } : undefined,
  );
};

export default function App() {
  const { apiKey, lang, messages, polaris } = useLoaderData<typeof loader>();
  return (
    <AppProvider isEmbeddedApp apiKey={apiKey} i18n={polaris}>
      <I18nProvider lang={lang} messages={messages}>
        <Nav />
        <Outlet />
      </I18nProvider>
    </AppProvider>
  );
}

function Nav() {
  const { t } = useI18n();
  return (
    <NavMenu>
      <Link to="/app" rel="home">{t("nav.home")}</Link>
      <Link to="/app/gallery">{t("nav.gallery")}</Link>
      <Link to="/app/schedule">{t("nav.schedule")}</Link>
      <Link to="/app/boosters">{t("nav.boosters")}</Link>
      <Link to="/app/settings">{t("nav.settings")}</Link>
      <Link to="/app/billing">{t("nav.plans")}</Link>
    </NavMenu>
  );
}

// Shopify needs Remix to catch thrown responses so headers are included.
export function ErrorBoundary() {
  const error = useRouteError();
  if (isRouteErrorResponse(error)) return boundary.error(error);
  // Unexpected errors: show them inside the admin frame instead of a blank page.
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", padding: 24, color: "#303030" }}>
      <Mascot width={96} />
      <ErrorText />
      <pre style={{ whiteSpace: "pre-wrap", fontSize: 12, background: "#f6f6f7", padding: 12, borderRadius: 8 }}>
        {error instanceof Error ? `${error.message}\n\n${error.stack ?? ""}` : String(error)}
      </pre>
    </div>
  );
}

/** Error copy in the admin's language when the provider is still mounted (English otherwise). */
function ErrorText() {
  const { t } = useI18n();
  return (
    <>
      <h1 style={{ fontSize: 20 }}>{t("error.title")}</h1>
      <p>{t("error.body")}</p>
    </>
  );
}

export const headers: HeadersFunction = (headersArgs) => boundary.headers(headersArgs);

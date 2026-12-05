import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, useRouteError } from "@remix-run/react";
import { Mascot } from "./components/Brand";

export default function App() {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <link rel="icon" href="/favicon.ico" sizes="48x48" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="preconnect" href="https://cdn.shopify.com/" />
        <link rel="stylesheet" href="https://cdn.shopify.com/static/fonts/inter/v4/styles.css" />
        <Meta />
        <Links />
      </head>
      <body>
        <Outlet />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

/** Last-resort error screen: anything better than a blank page inside the admin. */
export function ErrorBoundary() {
  const error = useRouteError();
  const title = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : "Something went wrong";
  const detail = isRouteErrorResponse(error) ? String(error.data ?? "") : error instanceof Error ? `${error.message}\n\n${error.stack ?? ""}` : String(error);
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <title>Glintfox error</title>
        <Meta />
        <Links />
      </head>
      <body style={{ fontFamily: "system-ui, sans-serif", padding: 24, color: "#303030" }}>
        <Mascot width={96} />
        <h1 style={{ fontSize: 20 }}>{title}</h1>
        <p>Glintfox hit an error loading this page. Reload to try again. If it keeps happening, copy the details below.</p>
        <pre style={{ whiteSpace: "pre-wrap", fontSize: 12, background: "#f6f6f7", padding: 12, borderRadius: 8 }}>{detail}</pre>
        <Scripts />
      </body>
    </html>
  );
}

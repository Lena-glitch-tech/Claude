import { assertNoUserErrors, gql, type AdminGraphql } from "./admin.server";

/**
 * The impact-test web pixel (extensions/glintfox-pixel). It exists only while a
 * Growth shop runs an impact test; otherwise it is deleted, so no pixel code runs
 * on the shop's storefront or checkout.
 */
const READ = `#graphql
  query GlintfoxPixel { webPixel { id settings } }`;
const CREATE = `#graphql
  mutation GlintfoxPixelCreate($webPixel: WebPixelInput!) {
    webPixelCreate(webPixel: $webPixel) { webPixel { id } userErrors { field message } }
  }`;
const UPDATE = `#graphql
  mutation GlintfoxPixelUpdate($id: ID!, $webPixel: WebPixelInput!) {
    webPixelUpdate(id: $id, webPixel: $webPixel) { webPixel { id } userErrors { field message } }
  }`;
const DELETE = `#graphql
  mutation GlintfoxPixelDelete($id: ID!) {
    webPixelDelete(id: $id) { deletedWebPixelId userErrors { field message } }
  }`;

export const pixelEndpoint = (appUrl = process.env.SHOPIFY_APP_URL ?? "") => (appUrl ? appUrl.replace(/\/$/, "") + "/api/uplift" : "");

async function current(admin: AdminGraphql): Promise<{ id: string; settings: string } | null> {
  try {
    return (await gql<{ webPixel: { id: string; settings: string } | null }>(admin, READ)).webPixel;
  } catch {
    // Shopify answers "No web pixel was found" as an error when none exists.
    return null;
  }
}

/** Creates, updates or deletes the pixel so it runs exactly when `wanted`. */
export async function syncPixel(admin: AdminGraphql, wanted: boolean): Promise<"on" | "off"> {
  const px = await current(admin);
  const endpoint = pixelEndpoint();
  if (!wanted || !endpoint) {
    if (px) {
      const d = await gql<{ webPixelDelete: { userErrors: { message: string }[] } }>(admin, DELETE, { id: px.id });
      assertNoUserErrors(d.webPixelDelete.userErrors, "webPixelDelete");
    }
    return "off";
  }
  const settings = JSON.stringify({ endpoint });
  if (!px) {
    const d = await gql<{ webPixelCreate: { userErrors: { message: string }[] } }>(admin, CREATE, { webPixel: { settings } });
    assertNoUserErrors(d.webPixelCreate.userErrors, "webPixelCreate");
  } else if (px.settings !== settings) {
    const d = await gql<{ webPixelUpdate: { userErrors: { message: string }[] } }>(admin, UPDATE, { id: px.id, webPixel: { settings } });
    assertNoUserErrors(d.webPixelUpdate.userErrors, "webPixelUpdate");
  }
  return "on";
}

import type { ActionFunctionArgs } from "@remix-run/node";
import { can } from "@glintfox/core";
import prisma from "../db.server";
import { authenticate } from "../shopify.server";
import { gql } from "../lib/admin.server";
import { getBilling } from "../lib/billing.server";

const STAGE = `#graphql
  mutation GlintfoxStage($input: [StagedUploadInput!]!) {
    stagedUploadsCreate(input: $input) {
      stagedTargets { url resourceUrl parameters { name value } }
      userErrors { field message }
    }
  }`;

const CREATE = `#graphql
  mutation GlintfoxFile($files: [FileCreateInput!]!) {
    fileCreate(files: $files) { files { id fileStatus } userErrors { field message } }
  }`;

const READ = `#graphql
  query GlintfoxFileUrl($id: ID!) { node(id: $id) { ... on MediaImage { fileStatus image { url } } } }`;

const ALLOWED = /^image\/(png|webp|gif|svg\+xml|jpeg)$/;

/** Two-step staged upload to Shopify Files (paid plans). */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await getBilling(admin);
  if (!can.upload(billing.plan)) return Response.json({ error: "Custom images need the Season Pass or Pro." }, { status: 402 });
  const body = await request.json();

  if (body.step === "stage") {
    if (!ALLOWED.test(body.mimeType) || Number(body.fileSize) > 2 * 1024 * 1024) return Response.json({ error: "Unsupported file" }, { status: 400 });
    const data = await gql<{ stagedUploadsCreate: { stagedTargets: { url: string; resourceUrl: string; parameters: { name: string; value: string }[] }[]; userErrors: { message: string }[] } }>(admin, STAGE, {
      input: [{ resource: "IMAGE", filename: String(body.filename).slice(0, 120), mimeType: body.mimeType, httpMethod: "POST", fileSize: String(body.fileSize) }],
    });
    const target = data.stagedUploadsCreate.stagedTargets[0];
    if (!target) return Response.json({ error: data.stagedUploadsCreate.userErrors.map((e) => e.message).join("; ") || "Upload failed" }, { status: 400 });
    return Response.json(target);
  }

  if (body.step === "create") {
    const created = await gql<{ fileCreate: { files: { id: string }[]; userErrors: { message: string }[] } }>(admin, CREATE, {
      files: [{ originalSource: body.resourceUrl, contentType: "IMAGE", alt: "Glintfox decoration" }],
    });
    const id = created.fileCreate.files[0]?.id;
    if (!id) return Response.json({ error: created.fileCreate.userErrors.map((e) => e.message).join("; ") || "Upload failed" }, { status: 400 });
    // Files are processed asynchronously; poll briefly for the CDN URL.
    for (let i = 0; i < 10; i++) {
      const node = await gql<{ node: { fileStatus: string; image: { url: string } | null } | null }>(admin, READ, { id });
      const url = node.node?.image?.url;
      if (url) {
        await prisma.upload.create({ data: { shop: session.shop, url, kind: "image" } });
        return Response.json({ url });
      }
      if (node.node?.fileStatus === "FAILED") break;
      await new Promise((r) => setTimeout(r, 800));
    }
    return Response.json({ error: "Shopify is still processing the image; try again in a moment." }, { status: 202 });
  }
  return Response.json({ error: "Unknown step" }, { status: 400 });
};

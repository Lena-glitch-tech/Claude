import type { HeadersFunction, LoaderFunctionArgs, MetaFunction } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { LEGAL_DOCS, legalDoc } from "../lib/legal.server";
import { LegalLayout } from "../components/LegalLayout";

/** Public legal document, e.g. /legal/privacy. No login needed (App Store listing links here). */
export const loader = ({ params }: LoaderFunctionArgs) => {
  const doc = legalDoc(params.doc ?? "");
  if (!doc) throw new Response("Not found", { status: 404 });
  if (doc.missing.length) console.warn(`[glintfox] legal/${doc.id}: set ${doc.missing.join(", ")}`);
  return { ...doc, nav: Object.entries(LEGAL_DOCS).map(([id, d]) => ({ id, title: d.title })) };
};

export const meta: MetaFunction<typeof loader> = ({ data }) => [{ title: data ? `${data.title} · Glintfox` : "Glintfox" }, { name: "robots", content: "index,follow" }];

export const headers: HeadersFunction = () => ({ "Cache-Control": "public, max-age=600" });

export default function LegalDocPage() {
  const d = useLoaderData<typeof loader>();
  return (
    <LegalLayout nav={d.nav} current={d.id} draft={d.missing.length > 0}>
      <article dangerouslySetInnerHTML={{ __html: d.html }} />
    </LegalLayout>
  );
}

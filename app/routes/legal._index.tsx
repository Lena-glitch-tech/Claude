import type { MetaFunction } from "@remix-run/node";
import { Link, useLoaderData } from "@remix-run/react";
import { LEGAL_DOCS } from "../lib/legal.server";
import { LegalLayout } from "../components/LegalLayout";

export const loader = () => ({ nav: Object.entries(LEGAL_DOCS).map(([id, d]) => ({ id, title: d.title })) });

export const meta: MetaFunction = () => [{ title: "Legal · Glintfox" }];

export default function LegalIndex() {
  const { nav } = useLoaderData<typeof loader>();
  return (
    <LegalLayout nav={nav}>
      <h1>Legal and privacy</h1>
      <p>How Glintfox handles data, the terms for using it, and how to use it fairly.</p>
      <ul>
        {nav.map((d) => (
          <li key={d.id}><Link to={`/legal/${d.id}`}>{d.title}</Link></li>
        ))}
      </ul>
    </LegalLayout>
  );
}

import type { ReactNode } from "react";
import { Link } from "@remix-run/react";
import { Logo } from "./Brand";

const CSS = `
.lg{font-family:Inter,system-ui,-apple-system,sans-serif;color:#202223;max-width:780px;margin:0 auto;padding:32px 20px 64px;line-height:1.6;font-size:16px}
.lg nav{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px;padding-bottom:16px;border-bottom:1px solid #e1e3e5;margin-bottom:24px}
.lg-logo{display:inline-block;margin-bottom:20px}
.lg a{color:#005bd3}.lg nav a[aria-current]{color:#202223;font-weight:600;text-decoration:none}
.lg h1{font-size:28px;line-height:1.25}.lg h2{font-size:20px;margin-top:32px}.lg h3{font-size:17px}
.lg .table{overflow-x:auto}.lg table{border-collapse:collapse;width:100%;font-size:14px;margin:12px 0}
.lg th,.lg td{border:1px solid #e1e3e5;padding:6px 8px;text-align:left;vertical-align:top}.lg th{background:#f6f6f7}
.lg code{background:#f1f2f3;padding:1px 4px;border-radius:4px;font-size:.9em}
.lg .draft{background:#fff5ea;border:1px solid #e0b252;border-radius:8px;padding:10px 14px;font-size:14px}
.lg footer{margin-top:48px;font-size:13px;color:#6d7175}
`;

/** Shared shell of the public /legal pages. */
export function LegalLayout({ nav, current, draft, children }: { nav: { id: string; title: string }[]; current?: string; draft?: boolean; children: ReactNode }) {
  return (
    <main className="lg">
      <style>{CSS}</style>
      <a href="/" className="lg-logo"><Logo width={128} /></a>
      <nav aria-label="Legal documents">
        <Link to="/legal" aria-current={current ? undefined : "page"}>Glintfox legal</Link>
        {nav.map((d) => (
          <Link key={d.id} to={`/legal/${d.id}`} aria-current={d.id === current ? "page" : undefined}>{d.title}</Link>
        ))}
      </nav>
      {draft && <p className="draft" role="note">Draft: some company details in this document have not been filled in yet.</p>}
      {children}
      <footer>These documents are written in English; translations, if any, are for convenience and the English version governs.</footer>
    </main>
  );
}

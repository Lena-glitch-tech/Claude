/**
 * Tiny Markdown renderer for the legal pages (our own files only): headings,
 * paragraphs, lists, tables, bold, italics, inline code and links. Everything
 * is HTML-escaped first; only same-site and https links are rendered.
 */
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function inline(s: string): string {
  return esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*([^*\s][^*]*)\*(?!\w)/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, text: string, href: string) =>
      /^(\/(?!\/)|https:\/\/|mailto:)/.test(href) ? `<a href="${href}">${text}</a>` : text,
    );
}

const slug = (s: string) => s.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function renderMarkdown(md: string): string {
  const out: string[] = [];
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  let i = 0;
  const isBlockStart = (l: string) => /^(#{1,4} |\s*[*-] |\s*\d+\. |\|)/.test(l);
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const h = /^(#{1,4}) (.*)$/.exec(line);
    if (h) {
      const html = inline(h[2]);
      out.push(`<h${h[1].length} id="${slug(html)}">${html}</h${h[1].length}>`);
      i++;
      continue;
    }
    if (line.startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && lines[i].startsWith("|")) {
        rows.push(lines[i].replace(/^\||\|\s*$/g, "").split("|").map((c) => c.trim()));
        i++;
      }
      const sep = rows[1]?.every((c) => /^:?-{3,}:?$/.test(c));
      const head = sep ? rows[0] : null;
      const body = sep ? rows.slice(2) : rows;
      out.push(
        "<div class=\"table\"><table>" +
          (head && head.some(Boolean) ? `<thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead>` : "") +
          `<tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
      );
      continue;
    }
    const li = /^\s*([*-]|\d+\.) /.exec(line);
    if (li) {
      const tag = /\d/.test(li[1]) ? "ol" : "ul";
      const items: string[] = [];
      while (i < lines.length && /^\s*([*-]|\d+\.) /.test(lines[i])) {
        let item = lines[i].replace(/^\s*([*-]|\d+\.) /, "");
        i++;
        // Continuation lines (indented, not a new item).
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([*-]|\d+\.) /.test(lines[i])) item += " " + lines[i++].trim();
        items.push(`<li>${inline(item)}</li>`);
      }
      out.push(`<${tag}>${items.join("")}</${tag}>`);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) para.push(lines[i++].trim());
    out.push(`<p>${inline(para.join(" "))}</p>`);
  }
  return out.join("\n");
}

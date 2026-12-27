/**
 * WordPress sends titles, excerpts and SEO fields as HTML. The contract carries
 * plain text, so every text field of the adapter goes through here once.
 */
const NAMED: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…",
  ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
};

/** One pass, so an escaped entity (`&amp;lt;`) stays the text its author wrote (`&lt;`). */
export function decodeEntities(text: string): string {
  return text.replace(/&(?:#(\d+)|#x([\da-f]+)|([a-z]+));/gi, (entity, dec, hex, name) => {
    if (name) return NAMED[name.toLowerCase()] ?? entity;
    const code = dec ? parseInt(dec, 10) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
  });
}

/** HTML → one line of plain text. Tags go first, so an escaped `&lt;b&gt;` is kept as text. */
export function toText(html: string): string {
  return decodeEntities(html.replace(/<[^>]+>/g, "")).replace(/\[…\]/g, "…").replace(/\s+/g, " ").trim();
}

/**
 * Rank Math SEO for the WordPress adapter (ADR-NEXT-S07 §5). Fetches the
 * plugin-rendered `<head>` for a URL and maps it into the `Seo` field-set —
 * the vendor stays inside this file; the rest of the app reads `post.seo`.
 *
 * Rank Math exposes: `/wp-json/rankmath/v1/getHead?url=…` → `{ head: "<title>…" }`.
 */
import type { Seo } from "./cms-client";
import { decodeEntities } from "./wordpress-text";

export async function fetchRankMathHead(pageUrl: string, apiBase: string): Promise<string> {
  const endpoint = `${apiBase.replace(/\/$/, "")}/wp-json/rankmath/v1/getHead?url=${encodeURIComponent(pageUrl)}`;
  const res = await fetch(endpoint, { next: { revalidate: 3600 } });
  if (!res.ok) return "";
  const data = (await res.json()) as { head?: string };
  return data.head ?? "";
}

/** Pull title / description / canonical / OG image / JSON-LD out of a `<head>` blob. */
export function parseRankMathHead(head: string): Partial<Seo> {
  if (!head) return {};
  const text = (re: RegExp) => decodeEntities(re.exec(head)?.[1] ?? "").trim() || undefined;
  const meta = (key: string, attr: "name" | "property" = "name") =>
    text(new RegExp(`<meta[^>]+${attr}=["']${key}["'][^>]+content=["']([^"']*)["']`, "i"));

  const title = text(/<title[^>]*>([^<]*)<\/title>/i);
  const canonical = text(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']*)["']/i);

  const jsonLdRaw = /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i.exec(head)?.[1];
  let jsonLd: Record<string, unknown> | undefined;
  if (jsonLdRaw) {
    try { jsonLd = JSON.parse(jsonLdRaw); } catch { jsonLd = undefined; }
  }

  return {
    title,
    description: meta("description"),
    ogImage: meta("og:image", "property"),
    canonical,
    jsonLd,
  };
}

/** Where the post lives: its address in the CMS, and its address on this site. */
export interface PostAddresses {
  cmsOrigins: string[];
  cmsPost: string;
  site: string; // origin, no trailing slash
  sitePost: string;
}

/**
 * Rank Math writes the CMS's own addresses into the head, while the post is
 * published on this site. The canonical goes back to the site unless an editor
 * pointed it at another host; the JSON-LD is mapped address by address.
 */
export function moveHeadToSite(seo: Partial<Seo>, at: PostAddresses): Partial<Seo> {
  const onCms = seo.canonical !== undefined && at.cmsOrigins.includes(originOf(seo.canonical) ?? "");
  return {
    ...seo,
    canonical: onCms ? undefined : seo.canonical,
    jsonLd: seo.jsonLd && JSON.parse(JSON.stringify(seo.jsonLd), (key, value) => {
      if (Array.isArray(value)) return value.filter((item) => item !== undefined);
      return typeof value === "string" ? moveAddress(key, value, at) : value;
    }),
  };
}

/** `undefined` leaves the property out: the CMS page has no counterpart on this site. */
function moveAddress(key: string, value: string, at: PostAddresses): string | undefined {
  if (/\s/.test(value) || !at.cmsOrigins.includes(originOf(value) ?? "")) return value;
  const url = new URL(value);
  if (/\/wp-(content|includes)\//.test(url.pathname)) return value; // a file, served by the CMS
  const page = trimSlash(url.origin + url.pathname) + url.search;
  if (page === trimSlash(at.cmsPost)) return at.sitePost + url.hash;
  if (page === url.origin) return `${at.site}/${url.hash}`;
  // An `@id` is a name other nodes refer to, so it moves along and is never dropped.
  return key === "@id" ? at.site + url.pathname + url.search + url.hash : undefined;
}

const trimSlash = (address: string) => address.replace(/\/$/, "");

function originOf(address: string): string | undefined {
  return /^https?:/i.test(address) && URL.canParse(address) ? new URL(address).origin : undefined;
}

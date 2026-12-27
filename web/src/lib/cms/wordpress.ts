/**
 * WordPress (headless) adapter (ADR-NEXT-S06) — REST to `wp-json/wp/v2`, mapping
 * WP response shapes → the domain `Post`. Responses are Zod-validated at this
 * seam (schema drift throws a typed error, ADR-NEXT-S09). SEO comes from Rank
 * Math (`rank-math.ts`). Selected by `CMS_CLIENT=wordpress`; reads
 * `WORDPRESS_API_URL`. Copy-paste this file + `rank-math.ts` +
 * `wordpress-text.ts` into a derived project to add a WordPress source — nothing
 * else changes.
 */
import { z } from "zod";
import type { CmsClient, ListParams, ListResult, Post, PostSummary, Seo } from "./cms-client";
import { fetchRankMathHead, moveHeadToSite, parseRankMathHead } from "./rank-math";
import { toText } from "./wordpress-text";

const WpPost = z.object({
  id: z.number(),
  slug: z.string(),
  date_gmt: z.string(),
  modified_gmt: z.string().optional(),
  link: z.url().optional(),
  title: z.object({ rendered: z.string() }),
  excerpt: z.object({ rendered: z.string() }),
  content: z.object({ rendered: z.string() }),
  _embedded: z
    .object({
      author: z.array(z.object({ name: z.string() })).optional(),
      "wp:featuredmedia": z.array(z.object({ source_url: z.string() })).optional(),
      "wp:term": z.array(z.array(z.object({ name: z.string(), taxonomy: z.string() }))).optional(),
    })
    .optional(),
});
type WpPost = z.infer<typeof WpPost>;

const MAX_PER_PAGE = 100; // the API's own limit

/** The count of all posts. Without it later pages are unknown, so its absence is an error. */
function totalOf(res: Response): number {
  const total = res.headers.get("X-WP-Total");
  if (total === null) throw new Error("WordPress answered without the X-WP-Total header");
  return Number(total);
}

export class WordpressClient implements CmsClient {
  /** `siteUrl` is this site's public address; without it the addresses in the JSON-LD are relative. */
  constructor(private readonly apiBase: string, private readonly siteUrl = "") {
    if (!apiBase) throw new Error("WordpressClient: WORDPRESS_API_URL is required");
  }

  private endpoint(pathname: string) {
    return `${this.apiBase.replace(/\/$/, "")}/wp-json/wp/v2/${pathname}`;
  }

  private toSummary(p: WpPost): PostSummary {
    const terms = p._embedded?.["wp:term"]?.flat() ?? [];
    return {
      slug: p.slug,
      title: toText(p.title.rendered),
      excerpt: toText(p.excerpt.rendered),
      date: `${p.date_gmt}Z`,
      author: p._embedded?.author?.[0]?.name,
      coverImage: p._embedded?.["wp:featuredmedia"]?.[0]?.source_url,
      categories: terms.filter((t) => t.taxonomy === "category").map((t) => toText(t.name)),
    };
  }

  private async seoFor(p: WpPost, summary: PostSummary): Promise<Seo> {
    const fallback: Seo = { title: summary.title, description: summary.excerpt, canonical: `/blog/${p.slug}` };
    if (!p.link) return fallback;
    const site = this.siteUrl.replace(/\/$/, "");
    const rm = moveHeadToSite(parseRankMathHead(await fetchRankMathHead(p.link, this.apiBase)), {
      // The API may be reached by an inner address, so the post's own link counts too.
      cmsOrigins: [new URL(this.apiBase).origin, new URL(p.link).origin],
      cmsPost: p.link,
      site,
      sitePost: `${site}/blog/${p.slug}`,
    });
    // Field by field: a head without a title must not erase the post's own.
    return {
      ...rm,
      title: rm.title ?? fallback.title,
      description: rm.description ?? fallback.description,
      canonical: rm.canonical ?? fallback.canonical,
    };
  }

  async listPosts(params: ListParams = {}): Promise<ListResult<PostSummary>> {
    const q = new URLSearchParams({ _embed: "1", per_page: String(params.perPage ?? 10), page: String(params.page ?? 1) });
    if (params.category) q.set("categories", params.category);
    const res = await fetch(this.endpoint(`posts?${q}`), { next: { revalidate: 3600 } });
    if (res.status === 400 && (await res.clone().json().catch(() => null))?.code === "rest_post_invalid_page_number") {
      return { items: [], total: 0 }; // past the last page
    }
    if (!res.ok) throw new Error(`WordPress listPosts failed: ${res.status}`);
    const raw = z.array(WpPost).parse(await res.json());
    return { items: raw.map((p) => this.toSummary(p)), total: totalOf(res) };
  }

  async getPost(slug: string): Promise<Post | null> {
    const res = await fetch(this.endpoint(`posts?_embed=1&slug=${encodeURIComponent(slug)}`), { next: { revalidate: 3600 } });
    if (!res.ok) throw new Error(`WordPress getPost failed: ${res.status}`);
    const p = z.array(WpPost).parse(await res.json())[0];
    if (!p) return null;
    const summary = this.toSummary(p);
    return {
      ...summary,
      bodyFormat: "html",
      body: p.content.rendered,
      seo: await this.seoFor(p, summary),
      updatedAt: `${p.modified_gmt ?? p.date_gmt}Z`,
    };
  }

  async listSlugs(): Promise<string[]> {
    const slugs: string[] = [];
    for (let page = 1, pageCount = 1; page <= pageCount; page++) {
      const res = await fetch(this.endpoint(`posts?per_page=${MAX_PER_PAGE}&page=${page}&_fields=slug`), { next: { revalidate: 3600 } });
      if (!res.ok) throw new Error(`WordPress listSlugs failed: ${res.status}`);
      slugs.push(...z.array(z.object({ slug: z.string() })).parse(await res.json()).map((p) => p.slug));
      pageCount = Math.ceil(totalOf(res) / MAX_PER_PAGE);
    }
    return slugs;
  }
}

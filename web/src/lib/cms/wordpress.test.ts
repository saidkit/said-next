import { describe, expect, it, vi } from "vitest";
import { WordpressClient } from "./wordpress";

const API = "https://cms.example.com";

function wpPost(id: number, over: Record<string, unknown> = {}) {
  return {
    id,
    slug: `post-${id}`,
    date_gmt: "2026-01-01T00:00:00",
    modified_gmt: "2026-02-01T00:00:00",
    title: { rendered: `Post ${id}` },
    excerpt: { rendered: "<p>Short.</p>" },
    content: { rendered: "<p>Body.</p>" },
    ...over,
  };
}

/** A stand-in for the WordPress API: `reply` gets the requested URL. */
function stubApi(reply: (url: URL) => Response) {
  const fake = vi.fn(async (input: string) => reply(new URL(input)));
  vi.stubGlobal("fetch", fake);
  return fake;
}

describe("WordpressClient", () => {
  it("refuses to start without an address", () => {
    expect(() => new WordpressClient("")).toThrow("WORDPRESS_API_URL");
  });

  it("maps a page of posts to the contract, with the total from the header", async () => {
    const fake = stubApi(() =>
      Response.json(
        [
          wpPost(1, {
            _embedded: {
              author: [{ name: "Ada" }],
              "wp:term": [[{ name: "News", taxonomy: "category" }, { name: "x", taxonomy: "post_tag" }]],
            },
          }),
        ],
        { headers: { "X-WP-Total": "41" } },
      ),
    );

    const { items, total } = await new WordpressClient(`${API}/`).listPosts({ page: 3, perPage: 20 });

    const url = new URL(fake.mock.calls[0][0]);
    expect(url.origin + url.pathname).toBe(`${API}/wp-json/wp/v2/posts`);
    expect(url.searchParams.get("page")).toBe("3");
    expect(url.searchParams.get("per_page")).toBe("20");
    expect(total).toBe(41);
    expect(items).toEqual([
      expect.objectContaining({
        slug: "post-1",
        title: "Post 1",
        excerpt: "Short.",
        date: "2026-01-01T00:00:00Z",
        author: "Ada",
        categories: ["News"],
      }),
    ]);
  });

  it("answers null for a slug that does not exist", async () => {
    stubApi(() => Response.json([]));
    expect(await new WordpressClient(API).getPost("missing")).toBeNull();
  });

  it("reads every page of slugs, and fails when one page fails", async () => {
    const all = Array.from({ length: 120 }, (_, i) => ({ slug: `post-${i + 1}` }));
    const page = (url: URL) => Number(url.searchParams.get("page"));
    const reply = (url: URL) =>
      Response.json(all.slice((page(url) - 1) * 100, page(url) * 100), { headers: { "X-WP-Total": "120" } });

    stubApi(reply);
    expect(await new WordpressClient(API).listSlugs()).toEqual(all.map((p) => p.slug));

    stubApi((url) => (page(url) === 2 ? new Response("", { status: 500 }) : reply(url)));
    await expect(new WordpressClient(API).listSlugs()).rejects.toThrow("500");
  });

  it("answers an empty page past the end, and throws when the total is missing", async () => {
    stubApi(() => Response.json({ code: "rest_post_invalid_page_number" }, { status: 400 }));
    expect((await new WordpressClient(API).listPosts({ page: 9 })).items).toEqual([]);
    stubApi(() => Response.json([wpPost(1)]));
    await expect(new WordpressClient(API).listPosts()).rejects.toThrow("X-WP-Total");
  });

  it("turns entities into characters in the title and the excerpt", async () => {
    const post = wpPost(1, {
      title: { rendered: "Tom &#8217;s &amp; <em>more</em> &#x2014; &amp;lt;b&amp;gt;" },
      excerpt: { rendered: "<p>A &#8220;short&#8221; one&nbsp;[&hellip;]</p>" },
    });
    stubApi(() => Response.json([post], { headers: { "X-WP-Total": "1" } }));
    const { items } = await new WordpressClient(API).listPosts();
    expect(items[0].title).toBe("Tom ’s & more — &lt;b&gt;");
    expect(items[0].excerpt).toBe("A “short” one …");
  });

  it("keeps the post's own title when the SEO head has only a description", async () => {
    stubApi((url) =>
      url.pathname.includes("rankmath")
        ? Response.json({ head: '<meta name="description" content="Salt &amp; pepper">' })
        : Response.json([wpPost(1, { link: `${API}/post-1` })]),
    );
    const post = await new WordpressClient(API).getPost("post-1");
    expect(post?.seo).toMatchObject({ title: "Post 1", description: "Salt & pepper", canonical: "/blog/post-1" });
  });

  describe("addresses in the SEO head", () => {
    const link = `${API}/post-1/`;
    const seoOf = async (head: string, api = API) => {
      stubApi((url) =>
        url.pathname.includes("rankmath") ? Response.json({ head }) : Response.json([wpPost(1, { link })]),
      );
      return (await new WordpressClient(api, "https://www.example.com/").getPost("post-1"))!.seo;
    };

    it("gives the post its address on the site when the canonical is on the CMS", async () => {
      const head = `<link rel="canonical" href="${link}" /><meta property="og:url" content="${link}" />`;
      expect((await seoOf(head)).canonical).toBe("/blog/post-1");
      // The API reached by an inner address, the head written with the public one.
      expect((await seoOf(head, "http://wordpress:8080")).canonical).toBe("/blog/post-1");
    });

    it("keeps a canonical that an editor pointed at another host", async () => {
      const head = '<link rel="canonical" href="https://partner.example.org/original/" />';
      expect((await seoOf(head)).canonical).toBe("https://partner.example.org/original/");
    });

    it("moves the JSON-LD to the site, and keeps files and other hosts", async () => {
      const graph = [
        { "@type": "Organization", "@id": `${API}/#organization`, url: API, sameAs: ["https://social.example.org/x", `${API}/team/`] },
        { "@type": "Person", "@id": `${API}/author/ada/`, name: "Ada", url: `${API}/author/ada/` },
        {
          "@type": "BlogPosting", "@id": `${link}#richSnippet`, headline: "Post 1", mainEntityOfPage: { "@id": `${link}#webpage` },
          url: link, author: { "@id": `${API}/author/ada/` }, image: `${API}/wp-content/uploads/a.png`,
        },
      ];
      const head = `<script type="application/ld+json" class="rank-math-schema">${JSON.stringify({ "@graph": graph })}</script>`;
      expect((await seoOf(head)).jsonLd).toEqual({
        "@graph": [
          {
            "@type": "Organization", "@id": "https://www.example.com/#organization", url: "https://www.example.com/",
            sameAs: ["https://social.example.org/x"],
          },
          { "@type": "Person", "@id": "https://www.example.com/author/ada/", name: "Ada" },
          {
            "@type": "BlogPosting", "@id": "https://www.example.com/blog/post-1#richSnippet", headline: "Post 1",
            mainEntityOfPage: { "@id": "https://www.example.com/blog/post-1#webpage" },
            url: "https://www.example.com/blog/post-1", author: { "@id": "https://www.example.com/author/ada/" },
            image: `${API}/wp-content/uploads/a.png`,
          },
        ],
      });
    });
  });

  it("throws when the API answers with an error or an unknown shape", async () => {
    stubApi(() => new Response("", { status: 503 }));
    await expect(new WordpressClient(API).listPosts()).rejects.toThrow("503");
    stubApi(() => Response.json([{ id: "not a post" }]));
    await expect(new WordpressClient(API).listPosts()).rejects.toThrow();
  });
});

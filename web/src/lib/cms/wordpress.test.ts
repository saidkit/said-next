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

  it("throws when the API answers with an error or an unknown shape", async () => {
    stubApi(() => new Response("", { status: 503 }));
    await expect(new WordpressClient(API).listPosts()).rejects.toThrow("503");
    stubApi(() => Response.json([{ id: "not a post" }]));
    await expect(new WordpressClient(API).listPosts()).rejects.toThrow();
  });
});

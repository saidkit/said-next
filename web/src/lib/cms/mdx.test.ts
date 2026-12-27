import { mkdir, mkdtemp, rmdir, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { CmsClient } from "./cms-client";

// The adapter reads `content/blog/` under the working directory; the test gives
// it a directory of its own, so it does not depend on the site's real posts.
let root: string;
let cms: CmsClient;

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), "mdx-adapter-"));
  const blog = path.join(root, "content", "blog");
  await mkdir(blog, { recursive: true });
  await writeFile(
    path.join(blog, "older.mdx"),
    "---\ntitle: Older\ndate: 2026-01-01\ncategories: news, tips\n---\n\n# Hello\n\nSome *body* text.\n",
  );
  await writeFile(
    path.join(blog, "newer.mdx"),
    "---\ntitle: Newer\ndate: 2026-02-01\nauthor: Ada\nexcerpt: Short.\nseoTitle: Newer for search\n---\n\nBody.\n",
  );

  vi.spyOn(process, "cwd").mockReturnValue(root);
  const { MdxClient } = await import("./mdx");
  cms = new MdxClient();
});

afterAll(async () => {
  vi.restoreAllMocks();
  const blog = path.join(root, "content", "blog");
  await unlink(path.join(blog, "older.mdx"));
  await unlink(path.join(blog, "newer.mdx"));
  for (const dir of [blog, path.dirname(blog), root]) await rmdir(dir);
});

describe("MdxClient", () => {
  it("lists posts newest first, with the total", async () => {
    const { items, total } = await cms.listPosts();
    expect(items.map((p) => p.slug)).toEqual(["newer", "older"]);
    expect(total).toBe(2);
  });

  it("returns one page of the list and still the full total", async () => {
    const { items, total } = await cms.listPosts({ page: 2, perPage: 1 });
    expect(items.map((p) => p.slug)).toEqual(["older"]);
    expect(total).toBe(2);
  });

  it("maps frontmatter to the post and its SEO fields", async () => {
    const post = await cms.getPost("newer");
    expect(post).toMatchObject({
      title: "Newer",
      author: "Ada",
      excerpt: "Short.",
      date: "2026-02-01T00:00:00.000Z",
      bodyFormat: "mdx",
      seo: { title: "Newer for search", description: "Short.", canonical: "/blog/newer" },
    });
  });

  it("fills the excerpt from the body and splits a category string", async () => {
    const post = await cms.getPost("older");
    expect(post?.excerpt).toBe("Hello Some body text.");
    expect(post?.categories).toEqual(["news", "tips"]);
  });

  it("answers null for a slug that does not exist", async () => {
    expect(await cms.getPost("missing")).toBeNull();
  });
});

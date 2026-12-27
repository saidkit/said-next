import { describe, expect, it } from "vitest";
import type { CmsClient, ListParams, PostSummary } from "@/lib/cms";
import { listAllPosts } from "./load-posts";

/** A content source with `count` posts; `failOn` makes that page fail. */
function fakeCms(count: number, failOn?: number): CmsClient {
  const all: PostSummary[] = Array.from({ length: count }, (_, i) => ({
    slug: `post-${i + 1}`, title: `Post ${i + 1}`, excerpt: "", date: "2026-01-01T00:00:00Z", categories: [],
  }));
  return {
    async listPosts({ page = 1, perPage = 10 }: ListParams = {}) {
      if (page === failOn) throw new Error(`page ${page} failed`);
      return { items: all.slice((page - 1) * perPage, page * perPage), total: count };
    },
    async getPost() { return null; },
    async listSlugs() { return all.map((p) => p.slug); },
  };
}

describe("listAllPosts", () => {
  it.each([0, 1, 100, 120, 250])("returns all %i posts, each once", async (count) => {
    const slugs = (await listAllPosts(fakeCms(count))).map((p) => p.slug);
    expect(slugs).toHaveLength(count);
    expect(new Set(slugs).size).toBe(count);
  });

  it("fails when a later page fails, and never returns a shorter list", async () => {
    await expect(listAllPosts(fakeCms(120, 2))).rejects.toThrow("page 2 failed");
  });
});

import { cache } from "react";
import { createCmsClient, type CmsClient, type PostSummary } from "@/lib/cms";

const INDEX_PAGE_SIZE = 20;
const FETCH_PAGE_SIZE = 100; // the most a WordPress API gives at once

/**
 * Blog data resolution (ADR-NEXT-S03 `server/`). Fetched on the server, deduped
 * per-request with React `cache()`, passed to components as props. Depends on the
 * `CmsClient` contract via the factory — never on a specific adapter.
 */
export const loadPosts = cache(async () => listAllPosts(await createCmsClient()));

/** Every post, page by page. A failed page throws: a short list would drop posts unseen. */
export async function listAllPosts(cms: CmsClient): Promise<PostSummary[]> {
  const posts: PostSummary[] = [];
  for (let page = 1, pageCount = 1; page <= pageCount; page++) {
    const { items, total } = await cms.listPosts({ page, perPage: FETCH_PAGE_SIZE });
    posts.push(...items);
    pageCount = Math.ceil(total / FETCH_PAGE_SIZE);
  }
  return posts;
}

/** One page of the blog index, with the number of pages for its links. */
export const loadPostPage = cache(async (page: number) => {
  const cms = await createCmsClient();
  const { items, total } = await cms.listPosts({ page, perPage: INDEX_PAGE_SIZE });
  return { items, pageCount: Math.ceil(total / INDEX_PAGE_SIZE) };
});

export const loadPost = cache(async (slug: string) => {
  const cms = await createCmsClient();
  return cms.getPost(slug);
});

export const loadSlugs = cache(async () => {
  const cms = await createCmsClient();
  return cms.listSlugs();
});

import type { Metadata } from "next";
import { Pager, PostList, loadPostPage } from "@/features/blog";

export const metadata: Metadata = { title: "Blog" };

// ISR — SSG-with-revalidation for CMS content (ADR-NEXT-S07).
export const revalidate = 3600;

export default async function BlogIndexPage() {
  const { items, pageCount } = await loadPostPage(1);
  return (
    <section>
      <h1>Blog</h1>
      <PostList posts={items} />
      <Pager page={1} pageCount={pageCount} />
    </section>
  );
}

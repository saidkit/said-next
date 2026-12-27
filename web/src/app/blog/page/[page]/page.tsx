import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Pager, PostList, loadPostPage } from "@/features/blog";

type Props = { params: Promise<{ page: string }> };

// Pages 2 and up of the blog index. A path, not `?page=`: reading `searchParams`
// would make `/blog` render per request instead of static + ISR (ADR-NEXT-S07).
export const revalidate = 3600;

export async function generateStaticParams() {
  const { pageCount } = await loadPostPage(1);
  return Array.from({ length: Math.max(pageCount - 1, 0) }, (_, i) => ({ page: String(i + 2) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Blog, page ${(await params).page}` };
}

export default async function BlogPageN({ params }: Props) {
  const { page: raw } = await params;
  const page = /^[1-9]\d*$/.test(raw) ? Number(raw) : 0;
  if (page < 2) notFound(); // page 1 lives at /blog
  const { items, pageCount } = await loadPostPage(page);
  if (items.length === 0) notFound();
  return (
    <section>
      <h1>Blog</h1>
      <PostList posts={items} />
      <Pager page={page} pageCount={pageCount} />
    </section>
  );
}

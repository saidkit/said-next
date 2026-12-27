import Link from "next/link";

const href = (page: number) => (page === 1 ? "/blog" : `/blog/page/${page}`);

/** RSC — links between the pages of the blog index; nothing when there is one page. */
export function Pager({ page, pageCount }: { page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  return (
    <nav className="pager" aria-label="Blog pages">
      {page > 1 ? <Link href={href(page - 1)} rel="prev">Newer posts</Link> : null}
      <span>Page {page} of {pageCount}</span>
      {page < pageCount ? <Link href={href(page + 1)} rel="next">Older posts</Link> : null}
    </nav>
  );
}

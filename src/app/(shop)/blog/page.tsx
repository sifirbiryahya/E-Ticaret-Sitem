import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import Link from "next/link";
import { Container } from "@/components/ui/container";
import { formatBlogDate, listBlogPosts } from "@/content/blog";

// Yer tutucu içerik: gerçek yazılar gelene kadar dizine alınmaz.
export const metadata: Metadata = pageMetadata({
  title: "Blog",
  description: "Yazılar ve haberler.",
  path: "/blog",
  noindex: true,
});

export default function BlogIndexPage() {
  const posts = listBlogPosts();
  return (
    <Container className="pt-10 pb-20">
      <div className="mx-auto max-w-(--container-legal)">
        <h1 className="text-28 font-extrabold">Blog</h1>
        <ul className="mt-8 flex flex-col divide-y divide-surface-line border-y border-surface-line">
          {posts.map((post) => (
            <li key={post.slug}>
              <article className="py-6">
                <time dateTime={post.date} className="text-13 text-fg-muted">
                  {formatBlogDate(post.date)}
                </time>
                <h2 className="mt-1 text-xl font-bold">
                  <Link href={`/blog/${post.slug}`} className="hover:underline">
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-2 text-15 text-review-text">{post.excerpt}</p>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </Container>
  );
}

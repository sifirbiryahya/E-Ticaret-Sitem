import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/ui/container";
import { blogPosts, findBlogPost, formatBlogDate } from "@/content/blog";

type Params = { slug: string };

export function generateStaticParams(): Params[] {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const post = findBlogPost(slug);
  if (!post) return { title: "Yazı bulunamadı", robots: { index: false } };
  return pageMetadata({ title: post.title, description: post.excerpt, path: `/blog/${post.slug}`, noindex: true });
}

export default async function BlogPostPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const post = findBlogPost(slug);
  if (!post) notFound();

  return (
    <Container className="pt-10 pb-20">
      <article className="mx-auto max-w-(--container-legal)">
        <Link href="/blog" className="text-sm text-fg-muted hover:text-fg hover:underline">
          ‹ Tüm yazılar
        </Link>
        <time dateTime={post.date} className="mt-6 block text-13 text-fg-muted">
          {formatBlogDate(post.date)}
        </time>
        <h1 className="mt-1 text-28 font-extrabold">{post.title}</h1>
        <div className="mt-6 flex flex-col gap-4 text-15 text-review-text">
          {post.body.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
        </div>
      </article>
    </Container>
  );
}

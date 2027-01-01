import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdBanner } from "@/components/AdBanner";
import { InfoPageShell } from "@/components/InfoPageShell";
import { BLOG_POSTS, formatBlogDate, getBlogPostBySlug } from "@/data/blog";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);
  if (!post) {
    return { title: "Post Not Found — InstaShare" };
  }
  return {
    title: `${post.title} — InstaShare Blog`,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      publishedTime: post.date,
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = getBlogPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const otherPosts = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 2);

  return (
    <InfoPageShell
      title={post.title}
      subtitle={`${post.category} · ${formatBlogDate(post.date)} · ${post.readTime} · By ${post.author}`}
    >
      <div className="mb-2">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-400 transition hover:text-sky-300"
        >
          ← Back to all posts
        </Link>
      </div>

      <div className="space-y-5 text-[15px] leading-7 text-slate-300">
        {post.content.map((block, index) => {
          switch (block.type) {
            case "paragraph":
              return <p key={index}>{block.text}</p>;
            case "heading":
              return (
                <h2
                  key={index}
                  className="pt-4 text-xl font-semibold tracking-tight text-slate-100"
                >
                  {block.text}
                </h2>
              );
            case "list":
              return (
                <ul key={index} className="list-disc space-y-2 pl-6 text-slate-300">
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              );
            case "code":
              return (
                <div
                  key={index}
                  className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0b0e14]"
                >
                  {block.label && (
                    <div className="border-b border-white/[0.06] bg-white/[0.02] px-4 py-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-500">
                      {block.label}
                    </div>
                  )}
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-sky-200">
                    {block.code}
                  </pre>
                </div>
              );
            case "note":
              return (
                <aside
                  key={index}
                  className="rounded-xl border border-sky-400/25 bg-sky-500/[0.07] px-5 py-4 text-sm leading-relaxed text-sky-100"
                >
                  {block.text}
                </aside>
              );
          }
        })}
      </div>

      <AdBanner slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_LOBBY} className="mt-10" />

      {otherPosts.length > 0 && (
        <section className="mt-12 border-t border-white/[0.08] pt-8">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            More from the blog
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {otherPosts.map((other) => (
              <Link
                key={other.slug}
                href={`/blog/${other.slug}`}
                className="rounded-xl border border-white/[0.08] bg-[#10141c]/70 p-4 transition hover:border-sky-400/35"
              >
                <div className="text-[11px] text-slate-500">
                  {formatBlogDate(other.date)} · {other.readTime}
                </div>
                <div className="mt-1.5 text-sm font-medium text-slate-100">{other.title}</div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </InfoPageShell>
  );
}

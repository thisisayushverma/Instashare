import type { Metadata } from "next";
import Link from "next/link";
import { InfoPageShell } from "@/components/InfoPageShell";
import { BLOG_POSTS, formatBlogDate } from "@/data/blog";

export const metadata: Metadata = {
  title: "Blog — InstaShare",
  description:
    "Build logs, WebRTC debugging notes, and practical guides on fast cross-platform local network file sharing.",
};

export default function BlogIndexPage() {
  return (
    <InfoPageShell
      title="Blog"
      subtitle="Short notes, debugging stories, and practical tips from building InstaShare."
    >
      <div className="space-y-4">
        {BLOG_POSTS.map((post) => (
          <article
            key={post.slug}
            className="group rounded-2xl border border-white/[0.08] bg-[#10141c]/75 p-6 transition hover:border-sky-400/35 hover:bg-[#121824]"
          >
            <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-slate-400">
              <span className="rounded-full bg-sky-500/15 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-sky-300">
                {post.category}
              </span>
              <time dateTime={post.date}>{formatBlogDate(post.date)}</time>
              <span className="text-slate-600">·</span>
              <span>{post.readTime}</span>
            </div>

            <h2 className="mt-3 text-lg font-semibold leading-snug text-slate-100 transition group-hover:text-sky-200">
              <Link href={`/blog/${post.slug}`}>{post.title}</Link>
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-400">{post.excerpt}</p>

            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="text-slate-500">By {post.author}</span>
              <Link
                href={`/blog/${post.slug}`}
                className="font-medium text-sky-400 transition group-hover:text-sky-300"
              >
                Read post →
              </Link>
            </div>
          </article>
        ))}
      </div>
    </InfoPageShell>
  );
}

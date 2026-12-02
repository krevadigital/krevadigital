import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";
import { getAllPosts, getAllTags } from "@/lib/data";
import { SITE_CONFIG } from "@/lib/site-config";
import { ArrowUpRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Insights & Journal",
  description: `Perspectives from ${SITE_CONFIG.name} on brand architecture, print design, Next.js engineering, and modern digital products.`,
  alternates: {
    canonical: `${SITE_CONFIG.domain}/blog`,
  },
};

interface BlogPageProps {
  searchParams: Promise<{ tag?: string }>;
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const { tag } = await searchParams;
  const currentTag = tag || "all";

  const [posts, tags] = await Promise.all([
    getAllPosts(currentTag),
    getAllTags(),
  ]);

  return (
    <div className="flex flex-col">
      {/* ─── BLOG HERO ────────────────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] kreva-surface-grid">
        <div className="container-kreva">
          <div className="max-w-4xl">
            <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
              Thinking, shared.
            </h1>

            <p className="mt-4 text-base sm:text-[1.0625rem] text-[var(--muted)] max-w-[65ch] leading-relaxed">
              Practical perspectives from {SITE_CONFIG.name} on brand systems,
              editorial print production, React architecture, and intentional UI
              engineering.
            </p>
          </div>

          {/* DYNAMIC TAG FILTER BAR */}
          <div className="mt-8 pt-6 border-t border-[var(--border)] flex flex-wrap items-center gap-2 sm:gap-3">
            <Link
              href="/blog"
              className={`min-h-[44px] inline-flex items-center px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                currentTag === "all"
                  ? "bg-[var(--navy)] text-white font-semibold"
                  : "bg-white border border-[var(--border)] text-[var(--navy)] hover:border-[var(--accent)]"
              }`}
            >
              All Topics
            </Link>

            {tags.map((t) => {
              const isActive = currentTag === t.slug;
              return (
                <Link
                  key={t.id}
                  href={`/blog?tag=${t.slug}`}
                  className={`min-h-[44px] inline-flex items-center px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[var(--navy)] text-white font-semibold"
                      : "bg-white border border-[var(--border)] text-[var(--navy)] hover:border-[var(--accent)]"
                  }`}
                >
                  {t.name}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── ARTICLES LIST ────────────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] bg-white">
        <div className="container-kreva">
          {posts.length === 0 ? (
            <div className="p-10 text-center rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] max-w-lg mx-auto">
              <span className="text-sm font-semibold text-[var(--navy)] block mb-2">
                No Articles Found
              </span>
              <p className="text-sm text-[var(--muted)]">
                No articles published under this topic yet.
              </p>
              <Link
                href="/blog"
                className="mt-5 inline-flex items-center min-h-[44px] text-sm font-semibold text-[var(--accent)] underline"
              >
                View all articles &rarr;
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border)]">
              {posts.map((post) => {
                const pubDate = new Date(post.publishedAt).toLocaleDateString(
                  "en-US",
                  { day: "numeric", month: "short", year: "numeric" }
                );

                return (
                  <article
                    key={post.id}
                    className="py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start group"
                  >
                    {/* Date & Author */}
                    <div className="lg:col-span-3 space-y-1 text-xs text-[var(--subtle)]">
                      <span className="block text-[var(--navy)] font-semibold text-sm">
                        {pubDate}
                      </span>
                      <span className="block">{post.readingTime}</span>
                      <span className="text-xs text-[var(--muted)] pt-1 block">
                        By {post.authorName} &bull; {post.authorRole}
                      </span>
                    </div>

                    {/* Title & Excerpt */}
                    <div className="lg:col-span-6 space-y-3">
                      <h2 className="text-fluid-h3 font-bold text-[var(--navy)] group-hover:text-[var(--accent)] transition-colors">
                        <Link href={`/blog/${post.slug}`}>{post.title}</Link>
                      </h2>

                      <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed line-clamp-3 max-w-[65ch]">
                        {post.excerpt}
                      </p>

                      <div className="pt-1 flex flex-wrap gap-2">
                        {post.tags.map((t) => (
                          <span
                            key={t}
                            className="px-2.5 py-0.5 rounded-md bg-[var(--surface)] text-xs font-medium text-[var(--navy)]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Cover Preview & Read Link */}
                    <div className="lg:col-span-3 flex flex-col items-start lg:items-end justify-between gap-4">
                      <Link
                        href={`/blog/${post.slug}`}
                        className="relative aspect-[16/10] w-full sm:max-w-xs overflow-hidden rounded-lg border border-[var(--border)] block"
                      >
                        <Image
                          src={post.coverImage}
                          alt={post.title}
                          fill
                          sizes="(max-width: 1024px) 100vw, 25vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      </Link>

                      <Link
                        href={`/blog/${post.slug}`}
                        className="text-sm font-semibold text-[var(--accent)] inline-flex items-center gap-1.5 min-h-[44px]"
                      >
                        <span>Read Article</span>
                        <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

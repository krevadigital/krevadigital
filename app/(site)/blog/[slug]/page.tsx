import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getAllPosts, getPostBySlug } from "@/lib/data";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { SITE_CONFIG } from "@/lib/site-config";
import { ArrowLeft, Calendar, Clock } from "lucide-react";

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const posts = await getAllPosts();
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    return { title: "Article Not Found" };
  }

  const rawTitle = post.metaTitle || post.title;
  const title = rawTitle.replace(/\s*\|\s*Kreva Digital/gi, "");
  const description = post.metaDescription || post.excerpt;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_CONFIG.domain}/blog/${post.slug}`,
    },
    openGraph: {
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      url: `${SITE_CONFIG.domain}/blog/${post.slug}`,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: post.coverImage,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
      type: "article",
      publishedTime: post.publishedAt,
      authors: [post.authorName],
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const allPosts = await getAllPosts();
  const relatedPosts = allPosts.filter((p) => p.slug !== post.slug).slice(0, 2);

  const formattedDate = new Date(post.publishedAt).toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: post.title,
        description: post.excerpt,
        image: post.coverImage,
        datePublished: post.publishedAt,
        author: {
          "@type": "Person",
          name: post.authorName,
          jobTitle: post.authorRole,
        },
        publisher: {
          "@type": "Organization",
          name: SITE_CONFIG.name,
          url: SITE_CONFIG.domain,
          logo: {
            "@type": "ImageObject",
            url: `${SITE_CONFIG.domain}${SITE_CONFIG.logo.full}`,
          },
        },
        mainEntityOfPage: {
          "@type": "WebPage",
          "@id": `${SITE_CONFIG.domain}/blog/${post.slug}`,
        },
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Insights", path: "/blog" },
        { name: post.title, path: `/blog/${post.slug}` },
      ]),
    ],
  };

  return (
    <article className="flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ─── ARTICLE HEADER ───────────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] kreva-surface-grid">
        <div className="container-kreva max-w-4xl">
          <div className="flex items-center gap-2 mb-6 text-sm">
            <Link
              href="/blog"
              className="text-[var(--muted)] hover:text-[var(--navy)] inline-flex items-center gap-1.5 min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Insights</span>
            </Link>
            <span className="text-[var(--subtle)]">/</span>
            <span className="text-[var(--accent)] font-semibold truncate">
              {post.title}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-[var(--subtle)] mb-5">
            <span className="inline-flex items-center gap-1.5 text-[var(--navy)] font-medium">
              <Calendar className="w-4 h-4 text-[var(--accent)]" />
              {formattedDate}
            </span>
            <span>&bull;</span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              {post.readingTime}
            </span>
            <span>&bull;</span>
            <span className="text-[var(--accent)] font-semibold">
              {post.authorName} ({post.authorRole})
            </span>
          </div>

          <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
            {post.title}
          </h1>

          <p className="mt-5 text-base sm:text-[1.0625rem] text-[var(--muted)] leading-relaxed max-w-[65ch]">
            {post.excerpt}
          </p>
        </div>
      </section>

      {/* ─── COVER IMAGE ──────────────────────────────────────────── */}
      <section className="border-b border-[var(--border)] bg-[var(--surface-subtle)]">
        <div className="container-kreva max-w-4xl py-8 md:py-12">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[var(--border)] shadow-lg">
            <Image
              src={post.coverImage}
              alt={post.title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 896px"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* ─── ARTICLE CONTENT BODY ─────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] bg-white">
        <div className="container-kreva max-w-3xl">
          <div
            className="prose prose-lg max-w-[65ch] text-[var(--navy)] font-sans leading-relaxed space-y-5 [&>h2]:text-fluid-h2 [&>h2]:font-bold [&>h2]:mt-8 [&>h2]:mb-3 [&>h2]:text-[var(--navy)] [&>p]:text-[var(--muted)] [&>p]:text-base [&>p]:sm:text-[1.0625rem] [&>p]:leading-relaxed [&>blockquote]:border-l-4 [&>blockquote]:border-[var(--accent)] [&>blockquote]:pl-5 [&>blockquote]:text-lg [&>blockquote]:font-medium [&>blockquote]:text-[var(--navy)]"
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          <div className="mt-10 pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {post.tags.map((t) => (
                <span
                  key={t}
                  className="px-3 py-1 rounded-md bg-[var(--surface)] text-xs font-medium text-[var(--navy)]"
                >
                  #{t}
                </span>
              ))}
            </div>

            <Link
              href="/blog"
              className="text-sm font-semibold text-[var(--accent)] hover:underline min-h-[44px] inline-flex items-center"
            >
              &larr; Return to Insights
            </Link>
          </div>
        </div>
      </section>

      {/* ─── RELATED ESSAYS ───────────────────────────────────────── */}
      {relatedPosts.length > 0 && (
        <section className="section-pad bg-[var(--surface-subtle)] border-b border-[var(--border)]">
          <div className="container-kreva max-w-4xl">
            <h2 className="text-fluid-h2 font-bold text-[var(--navy)] mb-8">
              Further Reading
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {relatedPosts.map((rPost) => (
                <Link
                  key={rPost.id}
                  href={`/blog/${rPost.slug}`}
                  className="group p-6 rounded-xl bg-white border border-[var(--border)] hover:border-[var(--accent)] transition-colors block"
                >
                  <span className="text-xs text-[var(--subtle)] block mb-2">
                    {rPost.readingTime}
                  </span>
                  <h3 className="text-fluid-h3 font-bold text-[var(--navy)] group-hover:text-[var(--accent)] transition-colors leading-snug">
                    {rPost.title}
                  </h3>
                  <p className="mt-2 text-sm text-[var(--muted)] line-clamp-2">
                    {rPost.excerpt}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}

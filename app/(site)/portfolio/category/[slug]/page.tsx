import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getCategories, getCategoryBySlug, getAllProjects } from "@/lib/data";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { SITE_CONFIG } from "@/lib/site-config";
import { ArrowLeft, ArrowUpRight } from "lucide-react";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return { title: "Category Not Found" };
  }

  const catMeta = category as { metaTitle?: string | null; metaDescription?: string | null };
  const rawTitle = catMeta.metaTitle || `${category.name} Portfolio`;
  const title = rawTitle.replace(/\s*\|\s*Kreva Digital/gi, "");
  const description =
    catMeta.metaDescription ||
    category.description ||
    `Explore ${category.name} projects crafted by ${SITE_CONFIG.name}.`;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_CONFIG.domain}/portfolio/category/${category.slug}`,
    },
    openGraph: {
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      url: `${SITE_CONFIG.domain}/portfolio/category/${category.slug}`,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: SITE_CONFIG.logo.ogDefault,
          width: 1200,
          height: 630,
          alt: category.name,
        },
      ],
      type: "website",
    },
  };
}

export default async function CategoryArchivePage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    notFound();
  }

  const projects = await getAllProjects(category.slug);
  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Selected Work", path: "/portfolio" },
    { name: category.name, path: `/portfolio/category/${category.slug}` },
  ]);

  return (
    <div className="flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <section className="section-pad border-b border-[var(--border)] kreva-surface-grid">
        <div className="container-kreva">
          <div className="flex items-center gap-2 mb-6 text-sm">
            <Link
              href="/portfolio"
              className="text-[var(--muted)] hover:text-[var(--navy)] inline-flex items-center gap-1.5 min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Selected Work</span>
            </Link>
            <span className="text-[var(--subtle)]">/</span>
            <span className="text-[var(--accent)] font-semibold">
              {category.name}
            </span>
          </div>

          <h1 className="text-fluid-h1 font-bold text-[var(--navy)] max-w-4xl">
            {category.name}
          </h1>

          {category.description && (
            <p className="mt-4 text-base sm:text-[1.0625rem] text-[var(--muted)] max-w-[65ch] leading-relaxed">
              {category.description}
            </p>
          )}
        </div>
      </section>

      <section className="section-pad border-b border-[var(--border)] bg-white">
        <div className="container-kreva">
          {projects.length === 0 ? (
            <div className="p-10 text-center rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] max-w-lg mx-auto">
              <span className="text-sm font-semibold text-[var(--navy)] block mb-2">
                No Projects Assigned
              </span>
              <p className="text-sm text-[var(--muted)]">
                New projects for {category.name} are coming soon.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {projects.map((project) => (
                <article
                  key={project.id}
                  className="group flex flex-col rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden hover:border-[var(--accent)] transition-colors"
                >
                  <Link
                    href={`/portfolio/${project.slug}`}
                    className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--surface)] block"
                  >
                    <Image
                      src={project.coverImage}
                      alt={project.title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                    <div className="absolute bottom-3 right-3 bg-[var(--navy)] text-white p-2.5 rounded-lg opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200">
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </Link>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between text-xs text-[var(--subtle)] mb-2">
                        <span>{project.clientName}</span>
                        <span>{project.year}</span>
                      </div>
                      <h2 className="text-fluid-h3 font-semibold text-[var(--navy)] group-hover:text-[var(--accent)] transition-colors">
                        <Link href={`/portfolio/${project.slug}`}>
                          {project.title}
                        </Link>
                      </h2>
                      <p className="mt-2 text-sm text-[var(--muted)] leading-relaxed line-clamp-2">
                        {project.shortDescription}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

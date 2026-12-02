import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { getAllProjects, getProjectBySlug } from "@/lib/data";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { SITE_CONFIG } from "@/lib/site-config";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ExternalLink } from "lucide-react";

interface ProjectPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const projects = await getAllProjects();
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) {
    return { title: "Project Not Found" };
  }

  const rawTitle = project.metaTitle || `${project.title} Case Study`;
  const title = rawTitle.replace(/\s*\|\s*Kreva Digital/gi, "");
  const description = project.metaDescription || project.shortDescription;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_CONFIG.domain}/portfolio/${project.slug}`,
    },
    openGraph: {
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      url: `${SITE_CONFIG.domain}/portfolio/${project.slug}`,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: project.coverImage,
          width: 1200,
          height: 630,
          alt: project.title,
        },
      ],
      type: "article",
    },
  };
}

export default async function CaseStudyPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const allProjects = await getAllProjects();
  const currentIndex = allProjects.findIndex((p) => p.slug === project.slug);
  const nextProject =
    currentIndex >= 0 && currentIndex < allProjects.length - 1
      ? allProjects[currentIndex + 1]
      : allProjects[0];
  const prevProject =
    currentIndex > 0 ? allProjects[currentIndex - 1] : allProjects[allProjects.length - 1];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        name: project.title,
        description: project.shortDescription,
        image: project.coverImage,
        creator: {
          "@type": "Organization",
          name: SITE_CONFIG.name,
          url: SITE_CONFIG.domain,
          logo: `${SITE_CONFIG.domain}${SITE_CONFIG.logo.full}`,
        },
        dateCreated: project.year,
        genre: project.servicesProvided.join(", "),
        headline: project.title,
        url: `${SITE_CONFIG.domain}/portfolio/${project.slug}`,
      },
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Selected Work", path: "/portfolio" },
        { name: project.title, path: `/portfolio/${project.slug}` },
      ]),
    ],
  };

  return (
    <article className="flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ─── CASE STUDY HEADER ────────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] kreva-surface-grid">
        <div className="container-kreva">
          <div className="flex items-center gap-2 mb-6 text-sm">
            <Link
              href="/portfolio"
              className="text-[var(--muted)] hover:text-[var(--navy)] inline-flex items-center gap-1.5 min-h-[44px]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Selected Work</span>
            </Link>
            <span className="text-[var(--subtle)]">/</span>
            <span className="text-[var(--accent)] font-semibold truncate">
              {project.title}
            </span>
          </div>

          <div className="max-w-4xl">
            <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
              {project.title}
            </h1>

            <p className="mt-5 text-base sm:text-[1.0625rem] text-[var(--muted)] leading-relaxed max-w-[65ch]">
              {project.shortDescription}
            </p>
          </div>

          <div className="mt-10 pt-6 border-t border-[var(--border)] grid grid-cols-2 sm:grid-cols-4 gap-6 text-sm">
            <div>
              <span className="text-xs text-[var(--subtle)] block mb-1">
                Client
              </span>
              <span className="text-[var(--navy)] font-semibold block">
                {project.clientName}
              </span>
            </div>

            <div>
              <span className="text-xs text-[var(--subtle)] block mb-1">
                Year
              </span>
              <span className="text-[var(--navy)] font-semibold block">
                {project.year}
              </span>
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <span className="text-xs text-[var(--subtle)] block mb-1.5">
                Services Provided
              </span>
              <div className="flex flex-wrap gap-1.5">
                {project.services && project.services.length > 0
                  ? project.services.map((srv) => (
                      <Link
                        key={srv.slug}
                        href={`/services/${srv.slug}`}
                        className="inline-flex items-center px-2.5 py-1 rounded-full bg-white border border-[var(--border)] text-xs font-semibold text-[var(--navy)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
                      >
                        {srv.title}
                      </Link>
                    ))
                  : project.servicesProvided.map((name) => (
                      <span
                        key={name}
                        className="inline-flex items-center px-2.5 py-1 rounded-full bg-white border border-[var(--border)] text-xs font-semibold text-[var(--navy)]"
                      >
                        {name}
                      </span>
                    ))}
              </div>
            </div>

            <div>
              <span className="text-xs text-[var(--subtle)] block mb-1">
                Live Link
              </span>
              {project.projectUrl ? (
                <a
                  href={project.projectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent)] font-semibold hover:underline inline-flex items-center gap-1"
                >
                  <span>Visit Site</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span className="text-[var(--muted)]">Private Deployment</span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ─── COVER IMAGE ─────────────────────────────────────────── */}
      <section className="border-b border-[var(--border)] bg-[var(--surface-subtle)]">
        <div className="container-kreva py-8 md:py-12">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-[var(--border)] shadow-lg">
            <Image
              src={project.coverImage}
              alt={project.title}
              fill
              priority
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* ─── CASE STUDY NARRATIVE ─────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] bg-white">
        <div className="container-kreva space-y-12 md:space-y-16">
          {project.challenge && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-4">
                <h2 className="text-fluid-h2 font-bold text-[var(--navy)]">
                  The Challenge
                </h2>
              </div>
              <div className="lg:col-span-8">
                <p className="text-base sm:text-[1.0625rem] text-[var(--muted)] leading-relaxed max-w-[65ch]">
                  {project.challenge}
                </p>
              </div>
            </div>
          )}

          {project.solution && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-10 border-t border-[var(--border)]">
              <div className="lg:col-span-4">
                <h2 className="text-fluid-h2 font-bold text-[var(--navy)]">
                  The Solution
                </h2>
              </div>
              <div className="lg:col-span-8">
                <p className="text-base sm:text-[1.0625rem] text-[var(--muted)] leading-relaxed max-w-[65ch]">
                  {project.solution}
                </p>
              </div>
            </div>
          )}

          {project.result && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-10 border-t border-[var(--border)]">
              <div className="lg:col-span-4">
                <h2 className="text-fluid-h2 font-bold text-[var(--navy)]">
                  The Result
                </h2>
              </div>
              <div className="lg:col-span-8 p-6 sm:p-8 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
                <blockquote className="text-lg sm:text-xl font-semibold text-[var(--navy)] leading-relaxed">
                  {project.result}
                </blockquote>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ─── GALLERY OF PROJECT IMAGERY ──────────────────────────── */}
      {project.images && project.images.length > 1 && (
        <section className="section-pad border-b border-[var(--border)] bg-[var(--surface-subtle)]">
          <div className="container-kreva">
            <h2 className="text-fluid-h2 font-bold text-[var(--navy)] mb-8">
              Project Gallery
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {project.images.slice(1).map((img, idx) => (
                <div
                  key={idx}
                  className="space-y-3 bg-white p-4 rounded-xl border border-[var(--border)]"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg">
                    <Image
                      src={img.url}
                      alt={img.alt || `${project.title} preview ${idx + 1}`}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover"
                    />
                  </div>
                  {img.alt && (
                    <span className="text-xs text-[var(--muted)] block">
                      {img.alt}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── PREVIOUS / NEXT PROJECT NAVIGATION ───────────────────── */}
      <section className="py-12 border-b border-[var(--border)] bg-white">
        <div className="container-kreva grid grid-cols-1 sm:grid-cols-2 gap-6">
          <Link
            href={`/portfolio/${prevProject.slug}`}
            className="group p-6 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors"
          >
            <span className="text-xs font-medium text-[var(--subtle)] block mb-1">
              &larr; Previous Project
            </span>
            <span className="text-fluid-h3 font-bold text-[var(--navy)] group-hover:text-[var(--accent)] transition-colors block">
              {prevProject.title}
            </span>
            <span className="text-xs text-[var(--muted)] mt-1 block">
              {prevProject.clientName}
            </span>
          </Link>

          <Link
            href={`/portfolio/${nextProject.slug}`}
            className="group p-6 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors sm:text-right"
          >
            <span className="text-xs font-medium text-[var(--subtle)] block mb-1">
              Next Project &rarr;
            </span>
            <span className="text-fluid-h3 font-bold text-[var(--navy)] group-hover:text-[var(--accent)] transition-colors block">
              {nextProject.title}
            </span>
            <span className="text-xs text-[var(--muted)] mt-1 block">
              {nextProject.clientName}
            </span>
          </Link>
        </div>
      </section>

      {/* ─── CTA BAND ────────────────────────────────────────────── */}
      <section className="section-pad bg-gradient-to-br from-[var(--navy)] to-[var(--accent)] text-white">
        <div className="container-kreva flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-fluid-h2 font-bold text-white">
              Start a similar project with {SITE_CONFIG.name}.
            </h2>
            <p className="mt-2 text-base text-blue-100/85">
              Tell us about your timeline and requirements.
            </p>
          </div>

          <Link href="/contact" className="shrink-0">
            <Button
              variant="primary"
              size="lg"
              className="w-full sm:w-auto bg-white text-[var(--navy)] hover:bg-blue-50"
            >
              Get a Quote &rarr;
            </Button>
          </Link>
        </div>
      </section>
    </article>
  );
}

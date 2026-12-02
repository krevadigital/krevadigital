import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";
import { getAllProjects, getCategories, getAllServices } from "@/lib/data";
import { SITE_CONFIG } from "@/lib/site-config";
import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "lucide-react";

export const metadata: Metadata = {
  title: "Selected Work & Case Studies",
  description: `Explore ${SITE_CONFIG.name}'s portfolio of brand identities, logos, brochures, catalogs, websites, and custom software solutions.`,
  alternates: {
    canonical: `${SITE_CONFIG.domain}/portfolio`,
  },
};

interface PortfolioPageProps {
  searchParams: Promise<{ category?: string; service?: string }>;
}

export default async function PortfolioPage({ searchParams }: PortfolioPageProps) {
  const { category, service } = await searchParams;
  const currentCategory = category || "all";
  const currentService = service || "all";

  const [categories, services, projects] = await Promise.all([
    getCategories(),
    getAllServices(),
    getAllProjects(currentCategory, currentService),
  ]);

  const buildFilterHref = (nextCategory: string, nextService: string) => {
    const params = new URLSearchParams();
    if (nextCategory && nextCategory !== "all") params.set("category", nextCategory);
    if (nextService && nextService !== "all") params.set("service", nextService);
    const qs = params.toString();
    return qs ? `/portfolio?${qs}` : "/portfolio";
  };

  return (
    <div className="flex flex-col">
      {/* ─── PORTFOLIO HERO ────────────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] kreva-surface-grid">
        <div className="container-kreva">
          <div className="max-w-4xl">
            <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
              Projects we&apos;re proud of.
            </h1>

            <p className="mt-4 text-base sm:text-[1.0625rem] text-[var(--muted)] max-w-[65ch] leading-relaxed">
              Selected branding, print literature, website development, and
              bespoke software platforms built for ambitious organizations.
            </p>
          </div>

          {/* DYNAMIC CATEGORY & SERVICE FILTER BARS */}
          <div className="mt-8 pt-6 border-t border-[var(--border)] space-y-4">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <Link
                href={buildFilterHref("all", currentService)}
                className={`min-h-[44px] inline-flex items-center px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                  currentCategory === "all"
                    ? "bg-[var(--navy)] text-white font-semibold"
                    : "bg-white border border-[var(--border)] text-[var(--navy)] hover:border-[var(--accent)]"
                }`}
              >
                All Work
              </Link>

              {categories.map((cat) => {
                const isActive = currentCategory === cat.slug;
                return (
                  <Link
                    key={cat.id}
                    href={buildFilterHref(cat.slug, currentService)}
                    className={`min-h-[44px] inline-flex items-center px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-[var(--navy)] text-white font-semibold"
                        : "bg-white border border-[var(--border)] text-[var(--navy)] hover:border-[var(--accent)]"
                    }`}
                  >
                    {cat.name}
                  </Link>
                );
              })}
            </div>

            {services.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--subtle)] mr-1">
                  Service:
                </span>
                <Link
                  href={buildFilterHref(currentCategory, "all")}
                  className={`min-h-[38px] inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    currentService === "all"
                      ? "bg-[var(--accent)] text-white font-semibold"
                      : "bg-[var(--surface)] text-[var(--navy)] hover:bg-[var(--surface-subtle)] border border-[var(--border)]"
                  }`}
                >
                  All Services
                </Link>
                {services.map((srv) => {
                  const isActive = currentService === srv.slug;
                  return (
                    <Link
                      key={srv.id}
                      href={buildFilterHref(currentCategory, srv.slug)}
                      className={`min-h-[38px] inline-flex items-center px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                        isActive
                          ? "bg-[var(--accent)] text-white font-semibold"
                          : "bg-white text-[var(--muted)] hover:text-[var(--navy)] border border-[var(--border)]"
                      }`}
                    >
                      {srv.title}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ─── CASE STUDIES GRID ────────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] bg-white">
        <div className="container-kreva">
          {projects.length === 0 ? (
            <div className="p-10 text-center rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] max-w-lg mx-auto">
              <span className="text-sm font-semibold text-[var(--navy)] block mb-2">
                No projects found
              </span>
              <p className="text-sm text-[var(--muted)]">
                No published projects match the selected{" "}
                {currentCategory !== "all" ? `category "${currentCategory}"` : ""}{" "}
                {currentCategory !== "all" && currentService !== "all" ? "and " : ""}
                {currentService !== "all" ? `service "${currentService}"` : ""} filter.
              </p>
              <Link
                href="/portfolio"
                className="mt-5 inline-flex items-center min-h-[44px] text-sm font-semibold text-[var(--accent)] underline"
              >
                View all case studies &rarr;
              </Link>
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

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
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

                    <div className="flex flex-wrap gap-1.5">
                      {project.services && project.services.length > 0
                        ? project.services.map((srv) => (
                            <Link
                              key={srv.slug}
                              href={`/portfolio?service=${encodeURIComponent(srv.slug)}${currentCategory !== "all" ? `&category=${encodeURIComponent(currentCategory)}` : ""}`}
                              className="px-2.5 py-1 rounded-md bg-white border border-[var(--border)] text-xs font-medium text-[var(--navy)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
                            >
                              {srv.title}
                            </Link>
                          ))
                        : project.servicesProvided.map((serviceName) => (
                            <span
                              key={serviceName}
                              className="px-2.5 py-1 rounded-md bg-white border border-[var(--border)] text-xs font-medium text-[var(--navy)]"
                            >
                              {serviceName}
                            </span>
                          ))}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ─── BOTTOM CTA BAND ──────────────────────────────────────── */}
      <section className="section-pad bg-gradient-to-br from-[var(--navy)] to-[var(--accent)] text-white">
        <div className="container-kreva flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-fluid-h2 font-bold text-white">
              Ready to build something remarkable?
            </h2>
            <p className="mt-2 text-base text-blue-100/85">
              Tell us about your brand or software goals.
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
    </div>
  );
}

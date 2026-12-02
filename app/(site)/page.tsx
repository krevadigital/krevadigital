import React, { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/site-config";
import {
  getFeaturedProjects,
  getAllServices,
  getClients,
} from "@/lib/data";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/site/section-header";
import { HeroVisual } from "@/components/site/hero-visual";
import {
  HomepageStatsStrip,
  HomepageStatsSkeleton,
} from "@/components/site/homepage-stats-strip";
import { ServicesBentoGrid } from "@/components/site/services-bento-grid";
import { SelectedWorkGrid } from "@/components/site/selected-work-grid";
import { ClientsMarquee } from "@/components/site/clients-marquee";
import {
  ArrowRight,
  Compass,
  PenTool,
  Code2,
  Rocket,
  Layers,
  Users,
  Zap,
  ShieldCheck,
} from "lucide-react";

export const metadata: Metadata = {
  alternates: {
    canonical: SITE_CONFIG.domain,
  },
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featuredProjects, services, clients] = await Promise.all([
    getFeaturedProjects(),
    getAllServices(),
    getClients(),
  ]);

  const processSteps = [
    {
      step: "1",
      title: "Discover",
      description:
        "We align on your commercial goals, audience positioning, and technical requirements before any pixel or line of code.",
      deliverable: "Strategy & Technical Blueprint",
      Icon: Compass,
    },
    {
      step: "2",
      title: "Design",
      description:
        "We shape distinctive marks, design systems, print collateral, and intuitive interfaces rooted in clarity and hierarchy.",
      deliverable: "Visual Identity & UI Prototype",
      Icon: PenTool,
    },
    {
      step: "3",
      title: "Build",
      description:
        "Precision implementation across press-ready print production and fast, accessible Next.js software architecture.",
      deliverable: "Production Codebase & Assets",
      Icon: Code2,
    },
    {
      step: "4",
      title: "Launch",
      description:
        "Cross-device QA, structured SEO setup, deployment, and post-launch support so your brand scales with confidence.",
      deliverable: "Live Release & Growth Governance",
      Icon: Rocket,
    },
  ];

  const whyKrevaBenefits = [
    {
      title: "Design & Code Under One Roof",
      description:
        "Brand designers and software architects collaborate in one studio—no fragmented handoffs or diluted intent.",
      Icon: Layers,
    },
    {
      title: "Senior Craft Directly",
      description:
        "Work directly with the design directors and principal engineers shaping your identity and shipping your code.",
      Icon: Users,
    },
    {
      title: "Speed & Search Built In",
      description:
        "Engineered from day one for sub-2s Largest Contentful Paint, WCAG accessibility, and structured SEO visibility.",
      Icon: Zap,
    },
    {
      title: "Clear Scope & Full Ownership",
      description:
        "Fixed milestone reviews, clean technical documentation, and 100% transfer of brand masters and source code.",
      Icon: ShieldCheck,
    },
  ];

  // Organization JSON-LD with official Kreva Digital logo
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_CONFIG.name,
    alternateName: SITE_CONFIG.shortName,
    url: SITE_CONFIG.domain,
    logo: `${SITE_CONFIG.domain}${SITE_CONFIG.logo.full}`,
    description: SITE_CONFIG.description,
    email: SITE_CONFIG.contact.email,
    telephone: SITE_CONFIG.contact.phone,
    sameAs: Object.values(SITE_CONFIG.socials),
  };

  return (
    <div className="flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />

      {/* ─── HERO SECTION ────────────────────────────────────────── */}
      <section className="relative section-pad border-b border-[var(--border)] overflow-hidden kreva-surface-grid">
        <div className="container-kreva">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Left Copy & Two Primary Actions */}
            <div className="lg:col-span-6">
              <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
                We build distinctive brands and{" "}
                <span className="text-[var(--accent)]">high-performance</span>{" "}
                digital systems for companies that lead.
              </h1>

              <p className="mt-5 text-base sm:text-[1.0625rem] text-[var(--muted)] max-w-[65ch] leading-relaxed">
                {SITE_CONFIG.description} Direct collaboration with senior
                designers and engineers from strategy through launch.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
                <Link href="/contact" className="w-full sm:w-auto">
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full sm:w-auto group flex items-center justify-center gap-2"
                  >
                    <span>Get a Quote</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link href="/portfolio" className="w-full sm:w-auto">
                  <Button variant="outline" size="lg" className="w-full sm:w-auto">
                    View Our Work
                  </Button>
                </Link>
              </div>
            </div>

            {/* Right Layered Mockup Visual Composition (below text on mobile) */}
            <div className="lg:col-span-6">
              <HeroVisual />
            </div>
          </div>
        </div>
      </section>

      {/* ─── SLIM STATS STRIP (DYNAMIC DB) ───────────────────────── */}
      <Suspense fallback={<HomepageStatsSkeleton />}>
        <HomepageStatsStrip />
      </Suspense>

      {/* ─── SERVICES BENTO GRID ─────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] bg-white">
        <div className="container-kreva">
          <SectionHeader
            title="Design and technology, under one roof."
            description="We unite brand identity, print collateral, and modern web engineering so every touchpoint speaks with one voice."
            action={
              <Link
                href="/services"
                className="text-sm font-semibold text-[var(--accent)] link-editorial inline-flex items-center gap-1.5 min-h-[44px]"
              >
                <span>View all services</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            }
          />

          <ServicesBentoGrid services={services} />
        </div>
      </section>

      {/* ─── SELECTED WORK ASYMMETRIC GRID ───────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] bg-[var(--surface)]/75">
        <div className="container-kreva">
          <SectionHeader
            title="Projects we're proud of."
            description="Selected brand identities, editorial catalogs, and custom digital platforms delivered for ambitious teams."
            action={
              <Link
                href="/portfolio"
                className="text-sm font-semibold text-[var(--accent)] link-editorial inline-flex items-center gap-1.5 min-h-[44px]"
              >
                <span>View all projects</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            }
          />

          <SelectedWorkGrid projects={featuredProjects} />

          <div className="mt-10 text-center">
            <Link href="/portfolio">
              <Button variant="primary" size="lg" className="gap-2">
                <span>View all projects</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ─── PROCESS CONNECTED TIMELINE ──────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] bg-white">
        <div className="container-kreva">
          <SectionHeader
            title="How an idea becomes a brand."
            description="A transparent four-stage framework from initial strategy through design, engineering, and launch."
          />

          {/* Connected Timeline: Vertical on Mobile/Tablet (<1024px), Horizontal on Desktop (1024px+) */}
          <div className="mt-12 relative">
            {/* Desktop Horizontal Connector */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-6 left-[12.5%] right-[12.5%] h-0.5 bg-[var(--accent)]/20 z-0"
            />

            {/* Mobile/Tablet Vertical Connector */}
            <div
              aria-hidden="true"
              className="lg:hidden absolute top-6 bottom-6 left-6 w-0.5 bg-[var(--accent)]/20 z-0"
            />

            <ol className="grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-6">
              {processSteps.map((step) => {
                const IconComponent = step.Icon;
                return (
                  <li
                    key={step.title}
                    className="relative pl-16 lg:pl-0 flex flex-col lg:items-start"
                  >
                    {/* Milestone Node */}
                    <div className="absolute left-0 top-0 lg:static w-12 h-12 rounded-full bg-white border-2 border-[var(--accent)] text-[var(--accent)] shadow-sm flex items-center justify-center z-10 lg:mb-5">
                      <IconComponent className="w-5 h-5" />
                    </div>

                    {/* Stage Card */}
                    <div className="w-full p-5 sm:p-6 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border)] flex-1 flex flex-col justify-between gap-4 hover:border-[var(--accent)] transition-colors">
                      <div>
                        <span className="text-xs font-semibold text-[var(--accent)] block mb-1">
                          Stage {step.step}
                        </span>
                        <h3 className="text-fluid-h3 font-bold text-[var(--navy)] mb-2">
                          {step.title}
                        </h3>
                        <p className="text-sm text-[var(--muted)] leading-relaxed">
                          {step.description}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[var(--border)]">
                        <span className="text-xs font-semibold text-[var(--navy)] block">
                          {step.deliverable}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* ─── WHY KREVA (4 BENEFIT BLOCKS) ────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] bg-[var(--surface-subtle)]">
        <div className="container-kreva">
          <SectionHeader
            title={`Why teams choose ${SITE_CONFIG.shortName}.`}
            description="Built for ambitious companies seeking senior execution without big-agency bureaucracy."
          />

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {whyKrevaBenefits.map((benefit) => {
              const Icon = benefit.Icon;
              return (
                <div
                  key={benefit.title}
                  className="p-6 rounded-2xl bg-white border border-[var(--border)] hover:border-[var(--accent)] transition-colors flex flex-col gap-4"
                >
                  <div className="w-11 h-11 rounded-xl bg-[var(--surface)] text-[var(--accent)] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-fluid-h3 font-bold text-[var(--navy)] mb-2">
                      {benefit.title}
                    </h3>
                    <p className="text-sm text-[var(--muted)] leading-relaxed">
                      {benefit.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ─── CLIENTS MARQUEE ─────────────────────────────────────── */}
      <ClientsMarquee clients={clients} />
    </div>
  );
}

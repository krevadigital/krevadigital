import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";
import { getAllServices } from "@/lib/data";
import { SITE_CONFIG } from "@/lib/site-config";
import { getServiceIconComponent, resolveHireAction } from "@/lib/service-icons";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/site/section-header";
import { ServicesBentoGrid } from "@/components/site/services-bento-grid";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";

export const metadata: Metadata = {
  title: "Services & Capabilities",
  description: `Explore ${SITE_CONFIG.name}'s services: Branding & Identity, Logo Design, Catalog Design, Brochure Design, Custom Software Development, and Website Development.`,
  alternates: {
    canonical: `${SITE_CONFIG.domain}/services`,
  },
};

export default async function ServicesPage() {
  const services = await getAllServices();

  return (
    <div className="flex flex-col">
      {/* ─── SERVICES HERO & BENTO OVERVIEW ──────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] kreva-surface-grid">
        <div className="container-kreva">
          <div className="max-w-4xl">
            <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
              Design and technology,{" "}
              <span className="text-[var(--accent)]">under one roof.</span>
            </h1>

            <p className="mt-5 text-base sm:text-[1.0625rem] text-[var(--muted)] max-w-[65ch] leading-relaxed">
              By combining visual brand systems with full-stack software
              engineering, we help businesses launch cohesive identities and fast,
              high-converting digital products.
            </p>
          </div>

          <ServicesBentoGrid services={services} />
        </div>
      </section>

      {/* ─── SERVICES LIST ───────────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] bg-white">
        <div className="container-kreva space-y-12 md:space-y-16">
          {services.map((service, index) => {
            const Icon = getServiceIconComponent(service.icon, index);
            const hireAction = resolveHireAction(service);

            return (
              <div
                key={service.id}
                id={service.slug}
                className="pt-10 first:pt-0 border-t first:border-t-0 border-[var(--border)] grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start"
              >
                {/* Left Summary */}
                <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-4">
                  <div className="flex items-center gap-3">
                    {service.imageUrl ? (
                      <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-[var(--border)] shrink-0">
                        <Image
                          src={service.imageUrl}
                          alt={service.title}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-11 h-11 rounded-lg bg-[var(--surface)] text-[var(--accent)] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                    )}
                    <h2 className="text-fluid-h2 font-bold text-[var(--navy)]">
                      {service.title}
                    </h2>
                  </div>

                  <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed">
                    {service.shortDescription}
                  </p>

                  <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
                    <Link href={`/services/${service.slug}`} className="w-full sm:w-auto">
                      <Button variant="primary" size="sm" className="w-full sm:w-auto gap-2 min-h-[44px]">
                        <span>Explore Details &amp; FAQs</span>
                        <ArrowRight className="w-4 h-4" />
                      </Button>
                    </Link>
                    {hireAction && (
                      <Link
                        href={`/contact?service=${encodeURIComponent(service.slug)}&hire=${encodeURIComponent(hireAction.queryValue)}`}
                        className="w-full sm:w-auto"
                      >
                        <Button variant="outline" size="sm" className="w-full sm:w-auto gap-1.5 min-h-[44px]">
                          <span>{hireAction.label}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>

                {/* Right Deliverables Card */}
                <div className="lg:col-span-8 bg-[var(--surface-subtle)] border border-[var(--border)] rounded-xl p-4 sm:p-6 lg:p-8 space-y-5 sm:space-y-6">
                  <div>
                    <span className="text-xs uppercase tracking-wider font-semibold text-[var(--accent)] block mb-2">
                      Overview
                    </span>
                    <p className="text-base text-[var(--navy)] leading-relaxed max-w-[65ch]">
                      {service.description}
                    </p>
                  </div>

                  <div className="pt-6 border-t border-[var(--border)]">
                    <span className="text-xs uppercase tracking-wider font-semibold text-[var(--subtle)] block mb-4">
                      Key Deliverables
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {service.deliverables.map((item, dIdx) => (
                        <div
                          key={dIdx}
                          className="flex items-start gap-2.5 p-3 rounded-lg bg-white border border-[var(--border)] text-sm text-[var(--navy)]"
                        >
                          <Check className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4 text-sm">
                    <span className="text-[var(--muted)]">
                      Typical Timeline: 4 &ndash; 10 Weeks
                    </span>
                    <Link
                      href={`/contact?service=${service.slug}`}
                      className="text-[var(--accent)] font-semibold hover:underline inline-flex items-center gap-1 min-h-[44px]"
                    >
                      <span>Get a Quote for {service.title}</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ─── WHY AN INTEGRATED STUDIO ─────────────────────────────── */}
      <section className="section-pad bg-[var(--surface-subtle)] border-b border-[var(--border)]">
        <div className="container-kreva">
          <SectionHeader
            title="Why choose an integrated partner?"
            description="Traditional agencies split design and engineering across disconnected teams. We keep them united."
          />

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 sm:p-8 rounded-xl bg-white border border-[var(--border)] space-y-3">
              <h3 className="text-fluid-h3 font-bold text-[var(--navy)]">
                Zero Design Dilution
              </h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                Our engineers care deeply about spacing and interaction polish,
                and our designers build for real-world responsive systems.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-xl bg-white border border-[var(--border)] space-y-3">
              <h3 className="text-fluid-h3 font-bold text-[var(--navy)]">
                Senior Practitioners Only
              </h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                You work directly with the creative directors and senior
                developers shaping your brand and writing your code.
              </p>
            </div>

            <div className="p-6 sm:p-8 rounded-xl bg-white border border-[var(--border)] space-y-3">
              <h3 className="text-fluid-h3 font-bold text-[var(--navy)]">
                Long-Term Scalability
              </h3>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                Clean brand guidelines and maintainable Next.js / PostgreSQL
                architectures designed to grow with your company.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CTA BAND ────────────────────────────────────────────── */}
      <section className="section-pad bg-gradient-to-br from-[var(--navy)] to-[var(--accent)] text-white">
        <div className="container-kreva flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-fluid-h2 font-bold text-white">
              Have a specific project scope in mind?
            </h2>
            <p className="mt-2 text-blue-100/85 text-base">
              Share your goals and get a tailored proposal from our team.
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

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/site-config";
import { STUDIO_TEAM } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/site/section-header";

export const metadata: Metadata = {
  title: "About Us",
  description: `${SITE_CONFIG.name} is an independent design and software engineering studio uniting brand identity, print design, and modern web development.`,
  alternates: {
    canonical: `${SITE_CONFIG.domain}/about`,
  },
};

export default function AboutPage() {
  const principles = [
    {
      title: "Clarity Over Clutter",
      description:
        "Great brands and software systems earn trust through clarity. We craft enduring geometry, purposeful typography, and intuitive user journeys.",
    },
    {
      title: "Direct Senior Collaboration",
      description:
        `When you work with ${SITE_CONFIG.name}, you collaborate directly with the designers and engineers crafting your brand and shipping your product.`,
    },
    {
      title: "Engineering Precision",
      description:
        "Clean TypeScript, scalable PostgreSQL schemas, accessible interfaces, and sub-second page speeds built into every project.",
    },
    {
      title: "Print & Digital Unity",
      description:
        "Your business cards, catalogs, and brochures should carry the exact same authority as your website and web software.",
    },
  ];

  const capabilities = [
    {
      category: "Brand Identity",
      items: [
        "Visual Identity Systems",
        "Bespoke Logos & Marks",
        "Brand Guidelines",
        "Typography & Art Direction",
      ],
    },
    {
      category: "Print & Collateral",
      items: [
        "Product Catalog Design",
        "Marketing Brochures",
        "Editorial Grid Layouts",
        "Print-Ready Production",
      ],
    },
    {
      category: "Web & Software",
      items: [
        "Next.js & React Websites",
        "Custom Web Applications",
        "PostgreSQL & Cloud APIs",
        "Secure Auth & Admin Portals",
      ],
    },
    {
      category: "Growth & SEO",
      items: [
        "Core Web Vitals Tuning",
        "JSON-LD Structured Data",
        "Technical SEO Architecture",
        "Conversion-Focused UX",
      ],
    },
  ];

  return (
    <div className="flex flex-col">
      {/* ─── ABOUT HERO ───────────────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] kreva-surface-grid">
        <div className="container-kreva">
          <div className="max-w-4xl">
            <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
              An independent studio dedicated to{" "}
              <span className="text-[var(--accent)]">distinction and craft.</span>
            </h1>

            <p className="mt-5 text-base sm:text-[1.0625rem] text-[var(--muted)] leading-relaxed max-w-[65ch]">
              {SITE_CONFIG.name} was founded on a straightforward belief: ambitious
              organizations deserve brand design and software engineering executed
              under one roof with equal care.
            </p>
          </div>
        </div>
      </section>

      {/* ─── STUDIO PRINCIPLES ────────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] bg-white">
        <div className="container-kreva">
          <SectionHeader
            title="The principles that guide our work."
            description="Every engagement follows clear standards so your brand looks credible and your technology performs reliably."
          />

          <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
            {principles.map((principle) => (
              <div
                key={principle.title}
                className="p-6 sm:p-8 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-3"
              >
                <h3 className="text-fluid-h3 font-bold text-[var(--navy)]">
                  {principle.title}
                </h3>
                <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed max-w-[65ch]">
                  {principle.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── STUDIO TEAM ─────────────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] bg-[var(--surface-subtle)]">
        <div className="container-kreva">
          <SectionHeader
            title="The team behind the work."
            description="Senior designers and technical architects leading every commission from kickoff through launch."
          />

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STUDIO_TEAM.map((member) => (
              <div
                key={member.name}
                className="group bg-white rounded-xl border border-[var(--border)] overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/3] bg-[var(--surface)] overflow-hidden">
                  <Image
                    src={member.photoUrl}
                    alt={member.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

                <div className="p-5 flex-1">
                  <h3 className="text-fluid-h3 font-semibold text-[var(--navy)]">
                    {member.name}
                  </h3>
                  <span className="text-xs font-semibold text-[var(--accent)] block mt-1">
                    {member.role}
                  </span>
                  <p className="text-sm text-[var(--muted)] leading-relaxed mt-2.5">
                    {member.bio}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CAPABILITIES MATRIX ─────────────────────────────────── */}
      <section className="section-pad bg-white border-b border-[var(--border)]">
        <div className="container-kreva">
          <SectionHeader
            title="Tools, technologies & capabilities."
            description="An integrated set of design and engineering disciplines across print and digital mediums."
          />

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {capabilities.map((cap) => (
              <div
                key={cap.category}
                className="p-6 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-4"
              >
                <h3 className="text-fluid-h3 font-bold text-[var(--navy)] pb-3 border-b border-[var(--border)]">
                  {cap.category}
                </h3>

                <ul className="space-y-2.5 text-sm text-[var(--muted)]">
                  {cap.items.map((item, idx) => (
                    <li key={idx} className="flex items-center gap-2.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── CONTACT CALL TO ACTION ──────────────────────────────── */}
      <section className="section-pad bg-gradient-to-br from-[var(--navy)] to-[var(--accent)] text-white">
        <div className="container-kreva text-center max-w-3xl mx-auto">
          <h2 className="text-fluid-h2 font-bold text-white">
            Let&apos;s build your brand&apos;s strongest presence.
          </h2>
          <p className="mt-4 text-base sm:text-[1.0625rem] text-blue-100/85 leading-relaxed">
            Whether you need a fresh identity, product catalog, or custom web
            application, we&apos;d love to hear what you&apos;re building.
          </p>
          <div className="mt-8 flex justify-center">
            <Link href="/contact">
              <Button
                variant="primary"
                size="lg"
                className="bg-white text-[var(--navy)] hover:bg-blue-50"
              >
                Get a Quote &rarr;
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { notFound, permanentRedirect } from "next/navigation";
import { Metadata } from "next";
import {
  getAllServices,
  getServiceBySlug,
  getProjectsForService,
  resolveServiceRedirectPath,
} from "@/lib/data";
import { resolveHireAction } from "@/lib/service-icons";
import { buildBreadcrumbJsonLd } from "@/lib/seo";
import { ServiceIcon } from "@/components/site/service-icon";
import { SITE_CONFIG } from "@/lib/site-config";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  HelpCircle,
  Clock,
  ShieldCheck,
} from "lucide-react";

interface ServicePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const services = await getAllServices();
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({
  params,
}: ServicePageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);

  if (!service) {
    return { title: "Service Not Found" };
  }

  const title = service.metaTitle
    ? service.metaTitle.replace(/\s*\|\s*Kreva Digital/gi, "")
    : service.title;
  const description = service.metaDescription || service.shortDescription;

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_CONFIG.domain}/services/${service.slug}`,
    },
    openGraph: {
      title: `${title} | ${SITE_CONFIG.name}`,
      description,
      url: `${SITE_CONFIG.domain}/services/${service.slug}`,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: SITE_CONFIG.logo.ogDefault,
          width: 1200,
          height: 630,
          alt: service.title,
        },
      ],
      type: "website",
    },
  };
}

export default async function ServiceDetailPage({ params }: ServicePageProps) {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);

  if (!service) {
    const redirectTarget = await resolveServiceRedirectPath(slug);
    if (redirectTarget) {
      permanentRedirect(redirectTarget);
    }
    notFound();
  }

  const hireAction = resolveHireAction(service);
  const relatedProjects = await getProjectsForService(service.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Service",
        "@id": `${SITE_CONFIG.domain}/services/${service.slug}#service`,
        name: service.title,
        description: service.shortDescription,
        provider: {
          "@type": "Organization",
          name: SITE_CONFIG.name,
          url: SITE_CONFIG.domain,
          logo: `${SITE_CONFIG.domain}${SITE_CONFIG.logo.full}`,
        },
        serviceType: service.title,
        termsOfService: `${SITE_CONFIG.domain}/terms`,
      },
      ...(service.faqs && service.faqs.length > 0
        ? [
          {
            "@type": "FAQPage",
            mainEntity: service.faqs.map((faq) => ({
              "@type": "Question",
              name: faq.question,
              acceptedAnswer: {
                "@type": "Answer",
                text: faq.answer,
              },
            })),
          },
        ]
        : []),
      buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Services", path: "/services" },
        { name: service.title, path: `/services/${service.slug}` },
      ]),
    ],
  };

  return (
    <article className="flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ─── HERO HEADER ──────────────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] kreva-surface-grid">
        <div className="container-kreva">
          <div className="flex flex-wrap items-center gap-2 mb-5 sm:mb-6 text-sm min-w-0">
            <Link
              href="/services"
              className="text-[var(--muted)] hover:text-[var(--navy)] inline-flex items-center gap-1.5 min-h-[44px] shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>All Services</span>
            </Link>
            <span className="text-[var(--subtle)]">/</span>
            <span className="text-[var(--accent)] font-semibold truncate">
              {service.title}
            </span>
          </div>

          <div className="max-w-4xl">
            <div className="mb-5">
              {service.imageUrl ? (
                <div className="relative w-14 h-14 rounded-xl overflow-hidden border border-[var(--border)] bg-white">
                  <Image
                    src={service.imageUrl}
                    alt={service.title}
                    fill
                    sizes="56px"
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="w-14 h-14 rounded-xl bg-[var(--surface)] text-[var(--accent)] flex items-center justify-center">
                  <ServiceIcon name={service.icon} className="w-6 h-6" />
                </div>
              )}
            </div>

            <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
              {service.title}
            </h1>

            <p className="mt-5 text-base sm:text-[1.0625rem] text-[var(--muted)] leading-relaxed max-w-[65ch]">
              {service.description}
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
              {hireAction ? (
                <Link
                  href={`/contact?service=${encodeURIComponent(service.slug)}&hire=${encodeURIComponent(hireAction.queryValue)}`}
                >
                  <Button variant="primary" size="lg" className="w-full sm:w-auto gap-2">
                    <span>{hireAction.label}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              ) : (
                <Link href={`/contact?service=${encodeURIComponent(service.slug)}`}>
                  <Button variant="primary" size="lg" className="w-full sm:w-auto gap-2">
                    <span>Get a Quote</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              )}
              <a
                href="#deliverables"
                className="inline-flex items-center justify-center min-h-[48px] px-6 rounded-lg border border-[var(--border-strong)] bg-white text-sm font-semibold text-[var(--navy)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
              >
                Review Deliverables &darr;
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ─── DELIVERABLES SECTION ─────────────────────────────────── */}
      <section id="deliverables" className="section-pad border-b border-[var(--border)] bg-white">
        <div className="container-kreva">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-4">
              <h2 className="text-fluid-h2 font-bold text-[var(--navy)]">
                What&apos;s Included
              </h2>
              <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed">
                Every deliverable is crafted from first principles and delivered
                production-ready for immediate real-world use.
              </p>

              <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-2.5 text-sm text-[var(--navy)]">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <span>Full intellectual property transfer</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  <span>Structured milestone reviews</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {service.deliverables.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] flex items-start gap-3"
                  >
                    <div className="w-7 h-7 rounded-md bg-[var(--surface)] text-[var(--accent)] flex items-center justify-center shrink-0">
                      <Check className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-medium text-[var(--navy)] leading-snug pt-0.5">
                      {item}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FAQS SECTION WITH SCHEMA ─────────────────────────────── */}
      {service.faqs && service.faqs.length > 0 && (
        <section className="section-pad bg-[var(--surface-subtle)] border-b border-[var(--border)]">
          <div className="container-kreva">
            <div className="max-w-3xl mb-10">
              <h2 className="text-fluid-h2 font-bold text-[var(--navy)]">
                Frequently Asked Questions
              </h2>
              <p className="text-sm sm:text-base text-[var(--muted)] mt-2">
                Common questions regarding scope, timelines, and deliverables for{" "}
                {service.title}.
              </p>
            </div>

            <div className="space-y-4 max-w-4xl">
              {service.faqs.map((faq, fIdx) => (
                <div
                  key={fIdx}
                  className="p-6 rounded-xl bg-white border border-[var(--border)]"
                >
                  <h3 className="text-fluid-h3 font-semibold text-[var(--navy)] mb-2 flex items-start gap-3">
                    <HelpCircle className="w-5 h-5 text-[var(--accent)] shrink-0 mt-1" />
                    <span>{faq.question}</span>
                  </h3>
                  <p className="text-sm sm:text-base text-[var(--muted)] leading-relaxed pl-8">
                    {faq.answer}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── RELATED CASE STUDIES ─────────────────────────────────── */}
      {relatedProjects.length > 0 && (
        <section className="section-pad border-b border-[var(--border)] bg-white">
          <div className="container-kreva">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <h2 className="text-fluid-h2 font-bold text-[var(--navy)]">
                Related Projects
              </h2>
              <Link
                href="/portfolio"
                className="text-sm font-semibold text-[var(--accent)] link-editorial inline-flex items-center gap-1.5 min-h-[44px]"
              >
                <span>View all projects</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProjects.slice(0, 3).map((p) => (
                <Link
                  key={p.id}
                  href={`/portfolio/${p.slug}`}
                  className="group block rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden hover:border-[var(--accent)] transition-colors"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-[var(--surface)]">
                    <Image
                      src={p.coverImage}
                      alt={p.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between text-xs text-[var(--subtle)] mb-1.5">
                      <span>{p.clientName}</span>
                      <span>{p.year}</span>
                    </div>
                    <h3 className="text-fluid-h3 font-semibold text-[var(--navy)] group-hover:text-[var(--accent)] transition-colors">
                      {p.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ─── BOTTOM CTA BAND ──────────────────────────────────────── */}
      <section className="section-pad bg-gradient-to-br from-[var(--navy)] to-[var(--accent)] text-white">
        <div className="container-kreva flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="text-fluid-h2 font-bold text-white">
              Start your {service.title} project
            </h2>
            <p className="mt-2 text-base text-blue-100/85 max-w-lg">
              Schedule a quick consultation to discuss your vision, timeline,
              and requirements.
            </p>
          </div>

          <Link href={`/contact?service=${service.slug}`} className="shrink-0">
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

import React from "react";
import { Metadata } from "next";
import { SITE_CONFIG } from "@/lib/site-config";
import { getAllServices, getPublicSiteSettings } from "@/lib/data";
import { QuoteForm } from "@/components/site/quote-form";
import { MessageSquare, ShieldCheck, ArrowUpRight, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Get a Quote | Start a Project",
  description: `Start a project with ${SITE_CONFIG.name}. Request a quote for branding, logo design, catalogs, brochures, websites, or custom software.`,
  alternates: {
    canonical: `${SITE_CONFIG.domain}/contact`,
  },
};

interface ContactPageProps {
  searchParams: Promise<{ service?: string; hire?: string }>;
}

export default async function ContactPage({ searchParams }: ContactPageProps) {
  const [{ service, hire }, services, siteSettings] = await Promise.all([
    searchParams,
    getAllServices(),
    getPublicSiteSettings(),
  ]);

  const formServices = services.map((s) => ({
    id: s.id,
    title: s.title,
    slug: s.slug,
    shortDescription: s.shortDescription,
    icon: s.icon,
    hireRole: s.hireRole,
    hireLabel: s.hireLabel,
  }));

  return (
    <div className="flex flex-col">
      {/* ─── CONTACT HERO ─────────────────────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] kreva-surface-grid">
        <div className="container-kreva">
          <div className="max-w-4xl">
            <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
              Start your next project with{" "}
              <span className="text-[var(--accent)]">{siteSettings.name}.</span>
            </h1>

            <p className="mt-4 text-base sm:text-[1.0625rem] text-[var(--muted)] max-w-[65ch] leading-relaxed">
              Share your requirements to receive a tailored quote for branding,
              print design, websites, or custom software.
            </p>
          </div>
        </div>
      </section>

      {/* ─── MAIN FORM & CONTACT DETAILS ──────────────────────────── */}
      <section className="section-pad border-b border-[var(--border)] bg-white">
        <div className="container-kreva">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Single-Page Quote Form (Col 7) */}
            <div className="lg:col-span-7">
              <QuoteForm
                services={formServices}
                initialService={service}
                initialHire={hire}
              />
            </div>

            {/* Right Studio Direct Contact Channels (Col 5) */}
            <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
              <div className="p-5 sm:p-8 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-5 min-w-0">
                <h2 className="text-fluid-h3 font-bold text-[var(--navy)] pb-3 border-b border-[var(--border)]">
                  Direct Contact Channels
                </h2>

                <div className="space-y-4 text-sm">
                  <div>
                    <span className="text-xs text-[var(--subtle)] block mb-1">
                      Project Inquiries
                    </span>
                    <a
                      href={`mailto:${siteSettings.email}`}
                      className="text-sm sm:text-base font-semibold text-[var(--accent)] hover:underline inline-flex items-center gap-1 min-h-[44px] break-all"
                    >
                      <span>{siteSettings.email}</span>
                      <ArrowUpRight className="w-4 h-4 shrink-0" />
                    </a>
                  </div>

                  <div>
                    <span className="text-xs text-[var(--subtle)] block mb-1">
                      Phone
                    </span>
                    <a
                      href={`tel:${siteSettings.phone.replace(/[^0-9+]/g, "")}`}
                      className="text-base font-semibold text-[var(--navy)] hover:underline inline-flex items-center min-h-[44px]"
                    >
                      {siteSettings.phone}
                    </a>
                  </div>

                  <div>
                    <span className="text-xs text-[var(--subtle)] block mb-1">
                      WhatsApp Direct
                    </span>
                    <a
                      href={siteSettings.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[var(--accent)] font-semibold hover:underline inline-flex items-center gap-1.5 min-h-[44px]"
                    >
                      <MessageSquare className="w-4 h-4 shrink-0" />
                      <span>Chat on WhatsApp ({siteSettings.whatsapp})</span>
                    </a>
                  </div>

                  {(siteSettings.city || siteSettings.address) && (
                    <div>
                      <span className="text-xs text-[var(--subtle)] block mb-1">
                        Location
                      </span>
                      <div className="inline-flex items-start gap-1.5 text-sm text-[var(--navy)]">
                        <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                        <span>
                          {[siteSettings.address, siteSettings.city]
                            .filter(Boolean)
                            .join(", ")}
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-[var(--border)] text-xs text-[var(--muted)]">
                  Business hours: {siteSettings.hours}
                </div>
              </div>

              <div className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                  <span className="font-semibold text-[var(--navy)] block mb-1">
                    Confidentiality &amp; NDA Protection
                  </span>
                  All project briefs, files, and technical requirements remain
                  strictly confidential. Mutual NDAs are available on request.
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

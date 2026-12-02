import React from "react";
import Link from "next/link";
import type { PublicSiteSettings } from "@/lib/data";
import { SITE_CONFIG } from "@/lib/site-config";
import { KrevaLogo } from "@/components/brand/kreva-logo";
import { Mail, Phone, MessageSquare, Globe } from "lucide-react";

const CURRENT_YEAR = new Date().getFullYear();

interface FooterProps {
  siteSettings?: PublicSiteSettings;
}

export function Footer({ siteSettings }: FooterProps) {
  const currentYear = CURRENT_YEAR;
  const brandName = siteSettings?.name || SITE_CONFIG.name;
  const tagline = siteSettings?.tagline || SITE_CONFIG.tagline;
  const email = siteSettings?.email || SITE_CONFIG.contact.email;
  const phone = siteSettings?.phone || SITE_CONFIG.contact.phone;
  const whatsappUrl =
    siteSettings?.whatsappUrl || SITE_CONFIG.contact.whatsappUrl;
  const socials = siteSettings?.socials || SITE_CONFIG.socials;

  return (
    <footer className="bg-[var(--navy)] text-white border-t border-white/10">
      <div className="container-kreva py-8 sm:py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 pb-6 border-b border-white/15">
          {/* Col 1: Brand + Tagline + Social Icons */}
          <div className="md:col-span-5 space-y-3">
            <KrevaLogo
              variant="full"
              surface="dark"
              size="sm"
              href="/"
              brandName={brandName}
            />
            <p className="text-xs sm:text-sm text-blue-100/80 max-w-xs leading-relaxed">
              {tagline}
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {socials.instagram && (
                <a
                  href={socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${brandName} on Instagram`}
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-[var(--accent)] text-white transition-colors"
                >
                  <svg
                    width="16"
                    height="16"
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                </a>
              )}
              {socials.linkedin && (
                <a
                  href={socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${brandName} on LinkedIn`}
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-[var(--accent)] text-white transition-colors"
                >
                  <svg
                    width="16"
                    height="16"
                    className="w-4 h-4"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                    <rect width="4" height="12" x="2" y="9" />
                    <circle cx="4" cy="4" r="2" />
                  </svg>
                </a>
              )}
              {socials.twitter && (
                <a
                  href={socials.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${brandName} on X / Twitter`}
                  className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-[var(--accent)] text-white transition-colors"
                >
                  <Globe className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div className="md:col-span-3 space-y-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-200/75 block">
              Navigation
            </span>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:text-sm">
              {SITE_CONFIG.footerQuickLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex items-center min-h-[36px] text-blue-100/85 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 3: Direct Contact Details */}
          <div className="md:col-span-4 space-y-2.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-200/75 block">
              Contact
            </span>
            <ul className="space-y-1 text-xs sm:text-sm">
              <li>
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-2 text-blue-100/90 hover:text-white transition-colors min-h-[36px] break-all"
                >
                  <Mail className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                  <span>{email}</span>
                </a>
              </li>
              <li>
                <a
                  href={`tel:${phone.replace(/[^0-9+]/g, "")}`}
                  className="inline-flex items-center gap-2 text-blue-100/90 hover:text-white transition-colors min-h-[36px]"
                >
                  <Phone className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                  <span>{phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-blue-100/90 hover:text-white transition-colors min-h-[36px]"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-blue-300 shrink-0" />
                  <span>WhatsApp Chat</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-blue-200/70">
          <span>
            &copy; {currentYear} {brandName}. All rights reserved.
          </span>

          <div className="flex items-center gap-5">
            <Link
              href="/privacy"
              className="hover:text-white transition-colors min-h-[36px] inline-flex items-center"
            >
              Privacy
            </Link>
            <Link
              href="/terms"
              className="hover:text-white transition-colors min-h-[36px] inline-flex items-center"
            >
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

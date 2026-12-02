"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_CONFIG } from "@/lib/site-config";
import type { PublicSiteSettings } from "@/lib/data";
import { KrevaLogo } from "@/components/brand/kreva-logo";
import { Button } from "@/components/ui/button";
import { X, ArrowRight, Mail, Phone } from "lucide-react";
import { cn } from "@/lib/utils";

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  services?: { id: string; title: string; slug: string }[];
  siteSettings?: PublicSiteSettings;
}

export function MobileNav({
  isOpen,
  onClose,
  services = SITE_CONFIG.services,
  siteSettings,
}: MobileNavProps) {
  const brandName = siteSettings?.name;
  const contactEmail = siteSettings?.email || SITE_CONFIG.contact.email;
  const contactPhone = siteSettings?.phone || SITE_CONFIG.contact.phone;
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);

  // Close drawer automatically only when navigating to a different route
  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      onClose();
    }
  }, [pathname, onClose]);

  // Lock body scroll & listen for Escape key
  useEffect(() => {
    if (!isOpen) {
      document.body.style.overflow = "";
      return;
    }

    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
      className="fixed inset-0 z-50 h-dvh w-full bg-white flex flex-col justify-between px-4 py-4 sm:p-8 overflow-y-auto animate-in fade-in duration-200"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
        <KrevaLogo
          variant="full"
          surface="light"
          size="navbar"
          href="/"
          brandName={brandName}
        />
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--navy)] hover:bg-[var(--surface)] active:bg-[var(--surface)] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links (Large 48px+ tap targets) */}
      <nav aria-label="Mobile menu links" className="my-auto py-6">
        <ul className="space-y-2">
          {[
            { label: "Home", href: "/" },
            ...SITE_CONFIG.navLinks,
          ].map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "min-h-[52px] px-4 rounded-xl flex items-center justify-between text-xl font-semibold tracking-tight transition-colors",
                    isActive
                      ? "bg-[var(--surface)] text-[var(--accent)]"
                      : "text-[var(--navy)] hover:bg-[var(--surface-subtle)] active:bg-[var(--surface)]"
                  )}
                >
                  <span>{item.label}</span>
                  <ArrowRight
                    className={cn(
                      "w-4 h-4",
                      isActive ? "text-[var(--accent)]" : "text-[var(--subtle)]"
                    )}
                  />
                </Link>
                {item.href === "/services" && services.length > 0 && (
                  <div className="mt-1 mb-2 pl-4 pr-2 grid grid-cols-1 gap-1">
                    {services.map((srv) => (
                      <Link
                        key={srv.id}
                        href={`/services/${srv.slug}`}
                        onClick={onClose}
                        className={cn(
                          "min-h-[44px] px-3 rounded-lg flex items-center text-sm font-medium transition-colors",
                          pathname === `/services/${srv.slug}`
                            ? "bg-[var(--surface)] text-[var(--accent)] font-semibold"
                            : "text-[var(--muted)] hover:text-[var(--navy)] hover:bg-[var(--surface-subtle)]"
                        )}
                      >
                        {srv.title}
                      </Link>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mt-6 pt-6 border-t border-[var(--border)]">
          <Link href="/contact" onClick={onClose} className="block">
            <Button variant="primary" size="lg" className="w-full justify-center gap-2">
              <span>Get a Quote</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </nav>

      {/* Bottom Contact Info */}
      <div className="pt-4 border-t border-[var(--border)] flex flex-col gap-3 text-sm pb-[env(safe-area-inset-bottom)]">
        <a
          href={`mailto:${contactEmail}`}
          className="inline-flex items-center gap-2 text-[var(--navy)] font-medium min-h-[44px]"
        >
          <Mail className="w-4 h-4 text-[var(--accent)]" />
          <span>{contactEmail}</span>
        </a>
        <a
          href={`tel:${contactPhone.replace(/[^0-9+]/g, "")}`}
          className="inline-flex items-center gap-2 text-[var(--muted)] min-h-[44px]"
        >
          <Phone className="w-4 h-4 text-[var(--accent)]" />
          <span>{contactPhone}</span>
        </a>
      </div>
    </div>
  );
}

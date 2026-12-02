"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_CONFIG } from "@/lib/site-config";
import type { PublicSiteSettings } from "@/lib/data";
import { KrevaLogo } from "@/components/brand/kreva-logo";
import { Button } from "@/components/ui/button";
import { MobileNav } from "@/components/site/mobile-nav";
import { Menu, ArrowRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface NavServiceSummary {
  id: string;
  title: string;
  slug: string;
  shortDescription?: string;
}

interface NavbarProps {
  services?: NavServiceSummary[];
  siteSettings?: PublicSiteSettings;
}

export function Navbar({
  services = SITE_CONFIG.services,
  siteSettings,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const pathname = usePathname();
  const prevPathnameRef = useRef(pathname);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleClose = useCallback(() => setMobileMenuOpen(false), []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 16);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (prevPathnameRef.current !== pathname) {
      prevPathnameRef.current = pathname;
      queueMicrotask(() => setServicesOpen(false));
    }
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setServicesOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setServicesOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-40 w-full transition-all duration-200 border-b",
          isScrolled
            ? "bg-white/95 backdrop-blur-md border-[var(--border)] py-2.5 shadow-[0_4px_20px_-10px_rgba(11,27,77,0.12)]"
            : "bg-white border-[var(--border)]/70 py-3.5"
        )}
      >
        <div className="container-kreva flex items-center justify-between gap-4">
          {/* Official Kreva Digital Logo */}
          <KrevaLogo
            variant="full"
            surface="light"
            size="navbar"
            href="/"
            brandName={siteSettings?.name}
          />

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 lg:gap-8"
          >
            {SITE_CONFIG.navLinks.map((link) => {
              const isActive =
                link.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(link.href);

              if (link.href === "/services") {
                return (
                  <div
                    key={link.href}
                    ref={dropdownRef}
                    className="relative"
                    onMouseEnter={() => setServicesOpen(true)}
                    onMouseLeave={() => setServicesOpen(false)}
                  >
                    <div className="inline-flex items-center gap-1">
                      <Link
                        href={link.href}
                        className={cn(
                          "text-sm font-medium transition-colors py-2 link-editorial",
                          isActive
                            ? "text-[var(--accent)] font-semibold"
                            : "text-[var(--muted)] hover:text-[var(--navy)]"
                        )}
                      >
                        {link.label}
                      </Link>
                      <button
                        type="button"
                        aria-label="Toggle services menu"
                        aria-expanded={servicesOpen}
                        onClick={() => setServicesOpen((prev) => !prev)}
                        className="p-1 rounded text-[var(--muted)] hover:text-[var(--navy)] cursor-pointer"
                      >
                        <ChevronDown
                          className={cn(
                            "w-3.5 h-3.5 transition-transform duration-150",
                            servicesOpen && "rotate-180"
                          )}
                        />
                      </button>
                    </div>

                    {servicesOpen && (
                      <div className="absolute left-0 top-full pt-2 w-72 z-50">
                        <div className="rounded-xl bg-white border border-[var(--border)] shadow-xl py-2">
                          {services.map((srv) => (
                            <Link
                              key={srv.id}
                              href={`/services/${srv.slug}`}
                              onClick={() => setServicesOpen(false)}
                              className={cn(
                                "block px-4 py-2.5 text-sm transition-colors",
                                pathname === `/services/${srv.slug}`
                                  ? "bg-[var(--surface)] text-[var(--accent)] font-semibold"
                                  : "text-[var(--navy)] hover:bg-[var(--surface-subtle)]"
                              )}
                            >
                              <span className="font-medium block">
                                {srv.title}
                              </span>
                            </Link>
                          ))}

                          <div className="my-1.5 border-t border-[var(--border)]" />

                          <Link
                            href="/services"
                            onClick={() => setServicesOpen(false)}
                            className="flex items-center justify-between px-4 py-2 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--surface-subtle)]"
                          >
                            <span>View all services</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "text-sm font-medium transition-colors py-2 link-editorial",
                    isActive
                      ? "text-[var(--accent)] font-semibold"
                      : "text-[var(--muted)] hover:text-[var(--navy)]"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Action CTAs */}
          <div className="flex items-center gap-3">
            <Link href="/contact" className="hidden sm:inline-flex">
              <Button
                variant="primary"
                size="sm"
                className="group flex items-center gap-2 min-h-[44px]"
              >
                <span>Get a Quote</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Button>
            </Link>

            {/* Mobile Hamburger Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              className="md:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--navy)] hover:bg-[var(--surface)] active:bg-[var(--surface)] transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Full-screen Slide-in Mobile Menu */}
      <MobileNav
        isOpen={mobileMenuOpen}
        onClose={handleClose}
        services={services}
        siteSettings={siteSettings}
      />
    </>
  );
}

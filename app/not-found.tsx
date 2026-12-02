import React from "react";
import Link from "next/link";
import { SITE_CONFIG } from "@/lib/site-config";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ArrowUpRight, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[80dvh] flex items-center justify-center section-pad px-4 sm:px-6 kreva-surface-grid">
      <div className="max-w-2xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)] bg-[var(--surface)] px-4 py-1.5 rounded-full border border-[var(--border)]">
          <Compass className="w-4 h-4" />
          <span>404 &bull; Page Not Found</span>
        </div>

        <h1 className="text-fluid-h1 font-bold text-[var(--navy)]">
          This page could not be found.
        </h1>

        <p className="text-base sm:text-[1.0625rem] text-[var(--muted)] max-w-[65ch] mx-auto leading-relaxed">
          The page or case study you requested may have moved or been updated.
          Use the links below to continue exploring {SITE_CONFIG.name}.
        </p>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link href="/" className="w-full sm:w-auto">
            <Button variant="primary" size="lg" className="w-full sm:w-auto gap-2">
              <ArrowLeft className="w-4 h-4" />
              <span>Return Home</span>
            </Button>
          </Link>
          <Link href="/portfolio" className="w-full sm:w-auto">
            <Button variant="outline" size="lg" className="w-full sm:w-auto gap-2">
              <span>View Our Work</span>
              <ArrowUpRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        <div className="pt-6 border-t border-[var(--border)] text-sm text-[var(--subtle)]">
          Need assistance? Email{" "}
          <a
            href={`mailto:${SITE_CONFIG.contact.email}`}
            className="text-[var(--accent)] font-semibold underline underline-offset-4"
          >
            {SITE_CONFIG.contact.email}
          </a>
        </div>
      </div>
    </div>
  );
}

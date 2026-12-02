import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { KrevaLogo } from "@/components/brand/kreva-logo";
import { SITE_CONFIG } from "@/lib/site-config";

interface AdminAuthShellProps {
  badgeLabel: string;
  badgeIcon?: React.ReactNode;
  subtitle?: string;
  children: React.ReactNode;
}

export function AdminAuthShell({
  badgeLabel,
  badgeIcon,
  subtitle = "Authorized KREVA Digital personnel only.",
  children,
}: AdminAuthShellProps) {
  return (
    <div className="min-h-dvh bg-[var(--surface-subtle)] flex flex-col justify-between p-4 sm:p-8 lg:p-12 kreva-surface-grid">
      <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--muted)] hover:text-[var(--navy)] transition-colors min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Return to Website</span>
        </Link>

        <div className="flex items-center gap-2 text-xs font-medium text-[var(--subtle)]">
          <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
          <span>Admin Access Portal</span>
        </div>
      </div>

      <main className="my-auto py-8 flex flex-col items-center justify-center">
        <div className="w-full max-w-md mx-auto">
          <div className="text-center mb-6 flex flex-col items-center">
            <KrevaLogo variant="full" surface="light" size="lg" href="/" />
            <div className="inline-flex items-center gap-2 mt-4 px-3.5 py-1.5 rounded-full bg-white border border-[var(--border)] text-xs font-semibold text-[var(--navy)] shadow-2xs">
              {badgeIcon}
              <span>{badgeLabel}</span>
            </div>
          </div>

          {children}

          <p className="mt-6 text-center text-xs text-[var(--subtle)] max-w-xs mx-auto leading-relaxed">
            {subtitle}
          </p>
        </div>
      </main>

      <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--subtle)]">
        <span>
          &copy; {new Date().getFullYear()} {SITE_CONFIG.name}
        </span>
        <span>Protected Admin Portal</span>
      </div>
    </div>
  );
}

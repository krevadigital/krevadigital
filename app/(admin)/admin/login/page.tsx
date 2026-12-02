import React from "react";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { SITE_CONFIG } from "@/lib/site-config";
import { KrevaLogo } from "@/components/brand/kreva-logo";
import { AdminLoginClient } from "@/components/admin/admin-login-client";
import { Lock, ArrowLeft, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Sign In",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string }>;
}) {
  const [{ userId }, resolvedParams] = await Promise.all([
    auth(),
    searchParams,
  ]);

  return (
    <div className="min-h-dvh bg-[var(--surface-subtle)] flex flex-col justify-between p-4 sm:p-8 lg:p-12 kreva-surface-grid">
      {/* Top Header */}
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

      {/* Main Login Card */}
      <div className="my-auto py-8 flex flex-col items-center justify-center">
        <div className="w-full max-w-md mx-auto">
          <div className="text-center mb-6 flex flex-col items-center">
            <KrevaLogo variant="full" surface="light" size="lg" href="/" />
            <div className="inline-flex items-center gap-2 mt-4 px-3.5 py-1.5 rounded-full bg-white border border-[var(--border)] text-xs font-semibold text-[var(--navy)]">
              <Lock className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>Admin Sign In</span>
            </div>
          </div>

          <AdminLoginClient
            hadStaleClerkSession={Boolean(userId)}
            reason={resolvedParams.reason}
          />

          <p className="mt-6 text-center text-xs text-[var(--subtle)] max-w-xs mx-auto">
            Authorized {SITE_CONFIG.name} personnel only. Sessions expire
            automatically when closed or idle.
          </p>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--subtle)]">
        <span>
          &copy; {new Date().getFullYear()} {SITE_CONFIG.name}
        </span>
        <span>Protected Admin Portal</span>
      </div>
    </div>
  );
}

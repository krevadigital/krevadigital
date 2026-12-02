import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { SITE_CONFIG } from "@/lib/site-config";
import { getCurrentAdminUser, logSecurityEvent } from "@/lib/auth";
import { AdminAccessDeniedActions } from "@/components/admin/admin-access-denied-actions";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Access Denied | Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AccessDeniedPage() {
  const currentAdmin = await getCurrentAdminUser();
  if (currentAdmin) {
    await logSecurityEvent({
      adminEmail: currentAdmin.email,
      action: "ADMIN_DENIED_ACCESS",
      entityId: currentAdmin.id,
      details: { route: "/admin/access-denied", role: currentAdmin.role },
    });
  }

  return (
    <div className="min-h-dvh bg-[var(--surface-subtle)] flex flex-col justify-between p-4 sm:p-8 lg:p-12 kreva-surface-grid">
      <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--muted)] hover:text-[var(--navy)] min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Public Website</span>
        </Link>
        <span className="font-mono text-xs text-[var(--subtle)]">
          HTTP 403 Forbidden
        </span>
      </div>

      <div className="my-auto py-10 max-w-lg mx-auto text-center">
        <div className="w-12 h-12 mx-auto mb-5 rounded-xl bg-red-100 border border-red-200 flex items-center justify-center text-red-700">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <span className="text-xs font-semibold uppercase tracking-wider text-red-700 block mb-2">
          Security Notice
        </span>

        <h1 className="admin-h1 text-[var(--navy)] mb-4">
          Administrative Access Denied
        </h1>

        <p className="text-sm text-[var(--muted)] leading-relaxed mb-8">
          Your current administrator role does not have permission to access this
          section of the {SITE_CONFIG.name} dashboard. Super Admin privileges are
          required for administrator management.
        </p>

        <AdminAccessDeniedActions isAuthenticated={Boolean(currentAdmin)} />

        <p className="mt-8 text-xs text-[var(--subtle)]">
          Need elevated permissions? Contact{" "}
          <a
            href={`mailto:${SITE_CONFIG.contact.email}`}
            className="text-[var(--accent)] font-semibold underline"
          >
            {SITE_CONFIG.contact.email}
          </a>
        </p>
      </div>

      <div className="pt-4 border-t border-[var(--border)] text-center text-xs text-[var(--subtle)]">
        {SITE_CONFIG.name} Security &bull; Access Blocked
      </div>
    </div>
  );
}

import React from "react";
import { requireAdminAuth } from "@/lib/auth";
import { getAdminIdleMinutes } from "@/lib/env";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminSessionGuard } from "@/components/admin/admin-session-guard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Dashboard",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Server-side guard: Enforce authenticated custom session, active status, role, and DB validation
  const admin = await requireAdminAuth();
  const idleMinutes = getAdminIdleMinutes();

  return (
    <AdminSessionGuard idleMinutes={idleMinutes} userEmail={admin.email}>
      <div className="min-h-dvh flex flex-col bg-[var(--surface-subtle)] text-[var(--navy)] overflow-x-hidden">
        <AdminHeader
          userEmail={admin.email}
          userName={admin.name}
          userRole={admin.role}
          userAvatarUrl={admin.profileImage}
        />

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-28 md:pb-12">
          {children}
        </main>
      </div>
    </AdminSessionGuard>
  );
}

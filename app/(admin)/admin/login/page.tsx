import React from "react";
import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { getCurrentAdminUser } from "@/lib/auth";
import { AdminAuthShell } from "@/components/admin/admin-auth-shell";
import { AdminLoginClient } from "@/components/admin/admin-login-client";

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
  const [currentAdmin, resolvedParams] = await Promise.all([
    getCurrentAdminUser(),
    searchParams,
  ]);

  if (currentAdmin) {
    redirect("/admin");
  }

  return (
    <AdminAuthShell
      badgeLabel="Admin Sign In"
      badgeIcon={<Lock className="w-3.5 h-3.5 text-[var(--accent)]" />}
      subtitle="Authorized KREVA Digital administrators only. All login attempts and sessions are audited."
    >
      <AdminLoginClient reason={resolvedParams.reason} />
    </AdminAuthShell>
  );
}

import React from "react";
import { KeyRound } from "lucide-react";
import { AdminAuthShell } from "@/components/admin/admin-auth-shell";
import { AdminForgotPasswordClient } from "@/components/admin/admin-forgot-password-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Forgot Password | Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminForgotPasswordPage() {
  return (
    <AdminAuthShell
      badgeLabel="Password Recovery"
      badgeIcon={<KeyRound className="w-3.5 h-3.5 text-[var(--accent)]" />}
      subtitle="Reset links expire after 15 minutes and invalidate all existing sessions upon completion."
    >
      <AdminForgotPasswordClient />
    </AdminAuthShell>
  );
}

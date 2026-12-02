import React from "react";
import Link from "next/link";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { AdminStatus, PasswordTokenPurpose } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashOpaqueToken } from "@/lib/admin-security";
import { Button } from "@/components/ui/button";
import { AdminAuthShell } from "@/components/admin/admin-auth-shell";
import { AdminPasswordTokenForm } from "@/components/admin/admin-password-token-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Complete Admin Setup | Admin",
  robots: {
    index: false,
    follow: false,
  },
};

async function getValidInviteAdminEmail(
  rawToken: string
): Promise<string | null> {
  if (rawToken.length < 32) return null;
  const tokenHash = hashOpaqueToken(rawToken);
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { admin: { select: { email: true, status: true } } },
  });

  if (
    record &&
    record.purpose === PasswordTokenPurpose.INVITE_SETUP &&
    record.usedAt === null &&
    record.expiresAt.getTime() > Date.now() &&
    record.admin.status === AdminStatus.ACTIVE
  ) {
    return record.admin.email;
  }
  return null;
}

export default async function AdminSetupPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const rawToken = token?.trim() || "";
  const validAdminEmail = await getValidInviteAdminEmail(rawToken);

  return (
    <AdminAuthShell
      badgeLabel="Account Verification & Setup"
      badgeIcon={<ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)]" />}
    >
      {validAdminEmail ? (
        <AdminPasswordTokenForm
          token={rawToken}
          mode="setup"
          adminEmail={validAdminEmail}
        />
      ) : (
        <div className="bg-white border border-[var(--border)] rounded-2xl shadow-sm p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-700">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-[var(--navy)]">
            Setup Link Invalid or Expired
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
            This invitation setup link is invalid or has expired. Ask a Super
            Admin to resend your invitation from the Administrators page, or
            use Forgot Password if your account is already active.
          </p>
          <div className="pt-2 flex flex-col gap-2.5">
            <Link href="/admin/login">
              <Button variant="primary" className="w-full">
                Go to Sign In
              </Button>
            </Link>
          </div>
        </div>
      )}
    </AdminAuthShell>
  );
}

import React from "react";
import Link from "next/link";
import { AlertTriangle, KeyRound } from "lucide-react";
import { AdminStatus, PasswordTokenPurpose } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { hashOpaqueToken } from "@/lib/admin-security";
import { Button } from "@/components/ui/button";
import { AdminAuthShell } from "@/components/admin/admin-auth-shell";
import { AdminPasswordTokenForm } from "@/components/admin/admin-password-token-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Reset Password | Admin",
  robots: {
    index: false,
    follow: false,
  },
};

async function isValidResetToken(rawToken: string): Promise<boolean> {
  if (rawToken.length < 32) return false;
  const tokenHash = hashOpaqueToken(rawToken);
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { admin: { select: { status: true } } },
  });

  return Boolean(
    record &&
      record.purpose === PasswordTokenPurpose.PASSWORD_RESET &&
      record.usedAt === null &&
      record.expiresAt.getTime() > Date.now() &&
      record.admin.status === AdminStatus.ACTIVE
  );
}

export default async function AdminResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const rawToken = token?.trim() || "";
  const isValidToken = await isValidResetToken(rawToken);

  return (
    <AdminAuthShell
      badgeLabel="Password Reset"
      badgeIcon={<KeyRound className="w-3.5 h-3.5 text-[var(--accent)]" />}
    >
      {isValidToken ? (
        <AdminPasswordTokenForm token={rawToken} mode="reset" />
      ) : (
        <div className="bg-white border border-[var(--border)] rounded-2xl shadow-sm p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-700">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-[var(--navy)]">
            Reset Link Invalid or Expired
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
            This password reset link has expired, was already used, or is
            invalid. Request a fresh link to continue.
          </p>
          <div className="pt-2 flex flex-col gap-2.5">
            <Link href="/admin/forgot-password">
              <Button variant="primary" className="w-full">
                Request New Reset Link
              </Button>
            </Link>
            <Link href="/admin/login">
              <Button variant="outline" className="w-full">
                Back to Sign In
              </Button>
            </Link>
          </div>
        </div>
      )}
    </AdminAuthShell>
  );
}

import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { AdminStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { maskEmailAddress } from "@/lib/admin-security";
import {
  ADMIN_OTP_PENDING_COOKIE,
  verifyOtpPendingToken,
} from "@/lib/admin-session-token";
import { AdminAuthShell } from "@/components/admin/admin-auth-shell";
import { AdminVerifyOtpClient } from "@/components/admin/admin-verify-otp-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Verify OTP | Admin",
  robots: {
    index: false,
    follow: false,
  },
};

async function loadPendingChallenge() {
  const cookieStore = await cookies();
  const pendingCookie = cookieStore.get(ADMIN_OTP_PENDING_COOKIE)?.value;
  const pending = await verifyOtpPendingToken(pendingCookie);

  if (!pending) return null;

  const challenge = await prisma.adminOtp.findUnique({
    where: { id: pending.cid },
    include: {
      admin: {
        select: { id: true, email: true, status: true },
      },
    },
  });

  if (
    !challenge ||
    challenge.adminId !== pending.aid ||
    challenge.usedAt !== null ||
    challenge.revoked ||
    challenge.admin.status !== AdminStatus.ACTIVE
  ) {
    return null;
  }

  const nowMs = Date.now();
  const elapsedMs = nowMs - challenge.lastSentAt.getTime();
  const initialCooldownSeconds = Math.max(
    0,
    Math.ceil((60 * 1000 - elapsedMs) / 1000)
  );
  const initialSecondsLeft = Math.max(
    0,
    Math.ceil((challenge.expiresAt.getTime() - nowMs) / 1000)
  );

  return {
    maskedEmail: maskEmailAddress(challenge.admin.email),
    expiresAtIso: challenge.expiresAt.toISOString(),
    initialCooldownSeconds,
    initialSecondsLeft,
  };
}

export default async function AdminVerifyOtpPage() {
  const data = await loadPendingChallenge();
  if (!data) {
    redirect("/admin/login?reason=otp_required");
  }

  return (
    <AdminAuthShell
      badgeLabel="Two-Factor Verification"
      badgeIcon={<KeyRound className="w-3.5 h-3.5 text-[var(--accent)]" />}
      subtitle="One-time verification codes expire after 5 minutes and can only be used once."
    >
      <AdminVerifyOtpClient
        maskedEmail={data.maskedEmail}
        initialExpiresAtIso={data.expiresAtIso}
        initialCooldownSeconds={data.initialCooldownSeconds}
        initialSecondsLeft={data.initialSecondsLeft}
      />
    </AdminAuthShell>
  );
}

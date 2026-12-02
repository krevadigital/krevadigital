import { NextRequest, NextResponse } from "next/server";
import { AdminStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logSecurityEvent } from "@/lib/auth";
import { sendAdminOtpEmail } from "@/lib/email";
import {
  assertSameOrigin,
  checkAndConsumeRateLimit,
  generateSixDigitOtp,
  getClientIp,
  hashOtp,
} from "@/lib/admin-security";
import {
  ADMIN_OTP_PENDING_COOKIE,
  verifyOtpPendingToken,
} from "@/lib/admin-session-token";

const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_RESENDS_PER_CHALLENGE = 5;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
};

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: "Invalid request origin." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const clientIp = getClientIp(req);
  const ipRate = await checkAndConsumeRateLimit({
    key: `resend-otp:ip:${clientIp}`,
    maxAttempts: 10,
    windowMs: 15 * 60 * 1000,
    blockDurationMs: 15 * 60 * 1000,
  });

  if (!ipRate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "Too many OTP resend requests. Please wait before trying again.",
      },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(ipRate.retryAfterSeconds),
        },
      }
    );
  }

  const pendingCookie = req.cookies.get(ADMIN_OTP_PENDING_COOKIE)?.value;
  const pendingPayload = await verifyOtpPendingToken(pendingCookie);

  if (!pendingPayload) {
    return NextResponse.json(
      {
        ok: false,
        error: "Verification session expired. Please sign in again.",
        code: "NO_PENDING_SESSION",
      },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const challenge = await prisma.adminOtp.findUnique({
    where: { id: pendingPayload.cid },
    include: { admin: true },
  });

  if (
    !challenge ||
    challenge.adminId !== pendingPayload.aid ||
    challenge.usedAt !== null ||
    challenge.revoked ||
    challenge.admin.status !== AdminStatus.ACTIVE
  ) {
    const res = NextResponse.json(
      {
        ok: false,
        error: "Verification challenge is no longer valid. Please sign in again.",
        code: "OTP_INVALID",
      },
      { status: 401, headers: NO_STORE_HEADERS }
    );
    res.cookies.delete({ name: ADMIN_OTP_PENDING_COOKIE, path: "/" });
    return res;
  }

  if (challenge.resendCount >= MAX_RESENDS_PER_CHALLENGE) {
    await prisma.adminOtp.update({
      where: { id: challenge.id },
      data: { revoked: true },
    });
    const res = NextResponse.json(
      {
        ok: false,
        error: "Maximum resend limit reached. Please sign in again.",
        code: "OTP_LOCKED",
      },
      { status: 429, headers: NO_STORE_HEADERS }
    );
    res.cookies.delete({ name: ADMIN_OTP_PENDING_COOKIE, path: "/" });
    return res;
  }

  const nowMs = Date.now();
  const elapsedMs = nowMs - challenge.lastSentAt.getTime();
  if (elapsedMs < RESEND_COOLDOWN_MS) {
    const waitSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsedMs) / 1000);
    return NextResponse.json(
      {
        ok: false,
        error: `Please wait ${waitSeconds}s before requesting another code.`,
        retryAfterSeconds: waitSeconds,
      },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(waitSeconds),
        },
      }
    );
  }

  const newOtp = generateSixDigitOtp();
  const newOtpHash = hashOtp(newOtp, challenge.id);
  const now = new Date(nowMs);
  const newExpiresAt = new Date(nowMs + 5 * 60 * 1000);

  const mailResult = await sendAdminOtpEmail({
    to: challenge.admin.email,
    name: challenge.admin.name,
    otp: newOtp,
    expiresMinutes: 5,
  });

  if (!mailResult.success) {
    return NextResponse.json(
      {
        ok: false,
        error: mailResult.error || "Unable to send verification code.",
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  await prisma.adminOtp.update({
    where: { id: challenge.id },
    data: {
      otpHash: newOtpHash,
      attempts: 0,
      resendCount: { increment: 1 },
      lastSentAt: now,
      expiresAt: newExpiresAt,
    },
  });

  await logSecurityEvent({
    adminEmail: challenge.admin.email,
    action: "ADMIN_OTP_RESENT",
    entityType: "AdminOtp",
    entityId: challenge.id,
    details: { ip: clientIp, resendCount: challenge.resendCount + 1 },
  });

  return NextResponse.json(
    {
      ok: true,
      cooldownSeconds: 60,
      expiresAt: newExpiresAt.toISOString(),
    },
    { headers: NO_STORE_HEADERS }
  );
}

import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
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
  verifyPassword,
} from "@/lib/admin-security";
import {
  ADMIN_OTP_PENDING_COOKIE,
  getOtpPendingCookieOptions,
  signOtpPendingToken,
} from "@/lib/admin-session-token";

const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(255),
  password: z.string().min(1, "Password is required").max(128),
  rememberMe: z.boolean().optional().default(false),
});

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
    key: `login:ip:${clientIp}`,
    maxAttempts: 15,
    windowMs: 15 * 60 * 1000,
    blockDurationMs: 15 * 60 * 1000,
  });

  if (!ipRate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many login attempts. Please try again in ${Math.ceil(ipRate.retryAfterSeconds / 60)} minute(s).`,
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

  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message || "Invalid email or password.",
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const emailRate = await checkAndConsumeRateLimit({
    key: `login:email:${normalizedEmail}`,
    maxAttempts: 8,
    windowMs: 15 * 60 * 1000,
    blockDurationMs: 15 * 60 * 1000,
  });

  if (!emailRate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: `Too many failed attempts for this account. Try again in ${Math.ceil(emailRate.retryAfterSeconds / 60)} minute(s).`,
      },
      {
        status: 429,
        headers: {
          ...NO_STORE_HEADERS,
          "Retry-After": String(emailRate.retryAfterSeconds),
        },
      }
    );
  }

  const admin = await prisma.admin.findUnique({
    where: { email: normalizedEmail },
  });

  const passwordValid = await verifyPassword(
    parsed.data.password,
    admin?.password
  );

  if (!admin || !passwordValid) {
    await logSecurityEvent({
      adminEmail: normalizedEmail,
      action: "ADMIN_LOGIN_FAILED",
      entityType: "Admin",
      entityId: admin?.id,
      details: { ip: clientIp, reason: "invalid_credentials" },
    });

    return NextResponse.json(
      { ok: false, error: "Invalid email or password." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  if (admin.status !== AdminStatus.ACTIVE) {
    await logSecurityEvent({
      adminEmail: admin.email,
      action: "ADMIN_LOGIN_BLOCKED",
      entityType: "Admin",
      entityId: admin.id,
      details: { ip: clientIp, reason: "account_disabled" },
    });

    return NextResponse.json(
      {
        ok: false,
        error:
          "This administrator account has been disabled. Contact a Super Admin.",
      },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  // Generate cryptographically secure 6-digit OTP & store only its HMAC hash
  const otp = generateSixDigitOtp();
  const challengeId = crypto.randomUUID();
  const otpHash = hashOtp(otp, challengeId);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);

  // Revoke any prior pending OTP challenges for this admin
  await prisma.adminOtp.updateMany({
    where: { adminId: admin.id, usedAt: null, revoked: false },
    data: { revoked: true },
  });

  await prisma.adminOtp.create({
    data: {
      id: challengeId,
      adminId: admin.id,
      otpHash,
      rememberMe: parsed.data.rememberMe,
      attempts: 0,
      maxAttempts: 5,
      resendCount: 0,
      lastSentAt: now,
      expiresAt,
    },
  });

  const mailResult = await sendAdminOtpEmail({
    to: admin.email,
    name: admin.name,
    otp,
    expiresMinutes: 5,
  });

  if (!mailResult.success) {
    await prisma.adminOtp.delete({ where: { id: challengeId } }).catch(() => null);
    return NextResponse.json(
      {
        ok: false,
        error:
          mailResult.error ||
          "Unable to send verification code email. Please verify SMTP settings.",
      },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const pendingCookieValue = await signOtpPendingToken(challengeId, admin.id);

  await logSecurityEvent({
    adminEmail: admin.email,
    action: "ADMIN_OTP_SENT",
    entityType: "AdminOtp",
    entityId: challengeId,
    details: { ip: clientIp },
  });

  const res = NextResponse.json(
    { ok: true, redirectTo: "/admin/verify-otp" },
    { headers: NO_STORE_HEADERS }
  );

  res.cookies.set(
    ADMIN_OTP_PENDING_COOKIE,
    pendingCookieValue,
    getOtpPendingCookieOptions()
  );

  return res;
}

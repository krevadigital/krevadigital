import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AdminStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logSecurityEvent } from "@/lib/auth";
import { getAdminMaxHours } from "@/lib/env";
import {
  assertSameOrigin,
  checkAndConsumeRateLimit,
  getClientIp,
  resetRateLimit,
  verifyOtpHash,
} from "@/lib/admin-security";
import {
  ADMIN_OTP_PENDING_COOKIE,
  ADMIN_REMEMBER_ME_DAYS,
  ADMIN_SESSION_COOKIE,
  getAdminSessionCookieOptions,
  signAdminSessionToken,
  verifyOtpPendingToken,
} from "@/lib/admin-session-token";

const verifyOtpSchema = z.object({
  otp: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Please enter the 6-digit verification code"),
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
    key: `verify-otp:ip:${clientIp}`,
    maxAttempts: 20,
    windowMs: 10 * 60 * 1000,
    blockDurationMs: 10 * 60 * 1000,
  });

  if (!ipRate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "Too many verification attempts. Please wait and try again.",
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
    const res = NextResponse.json(
      {
        ok: false,
        error: "Verification session expired. Please sign in again.",
        code: "NO_PENDING_SESSION",
      },
      { status: 401, headers: NO_STORE_HEADERS }
    );
    res.cookies.delete({ name: ADMIN_OTP_PENDING_COOKIE, path: "/" });
    return res;
  }

  const body = await req.json().catch(() => null);
  const parsed = verifyOtpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message || "Invalid 6-digit code.",
      },
      { status: 400, headers: NO_STORE_HEADERS }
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
    challenge.revoked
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

  if (challenge.admin.status !== AdminStatus.ACTIVE) {
    await prisma.adminOtp.update({
      where: { id: challenge.id },
      data: { revoked: true },
    });
    const res = NextResponse.json(
      {
        ok: false,
        error: "This administrator account has been disabled.",
        code: "ACCOUNT_DISABLED",
      },
      { status: 403, headers: NO_STORE_HEADERS }
    );
    res.cookies.delete({ name: ADMIN_OTP_PENDING_COOKIE, path: "/" });
    return res;
  }

  const now = new Date();
  if (challenge.expiresAt.getTime() <= now.getTime()) {
    return NextResponse.json(
      {
        ok: false,
        error: "This verification code has expired. Request a new code below.",
        code: "OTP_EXPIRED",
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  if (challenge.attempts >= challenge.maxAttempts) {
    await prisma.adminOtp.update({
      where: { id: challenge.id },
      data: { revoked: true },
    });
    const res = NextResponse.json(
      {
        ok: false,
        error: "Maximum incorrect attempts reached. Please sign in again.",
        code: "OTP_LOCKED",
      },
      { status: 429, headers: NO_STORE_HEADERS }
    );
    res.cookies.delete({ name: ADMIN_OTP_PENDING_COOKIE, path: "/" });
    return res;
  }

  const isMatch = verifyOtpHash(
    parsed.data.otp,
    challenge.id,
    challenge.otpHash
  );

  if (!isMatch) {
    const nextAttempts = challenge.attempts + 1;
    const locked = nextAttempts >= challenge.maxAttempts;

    await prisma.adminOtp.update({
      where: { id: challenge.id },
      data: {
        attempts: nextAttempts,
        revoked: locked,
      },
    });

    await logSecurityEvent({
      adminEmail: challenge.admin.email,
      action: "ADMIN_OTP_FAILED",
      entityType: "AdminOtp",
      entityId: challenge.id,
      details: { ip: clientIp, attempts: nextAttempts, locked },
    });

    if (locked) {
      const res = NextResponse.json(
        {
          ok: false,
          error: "Too many incorrect attempts. Please sign in again.",
          code: "OTP_LOCKED",
        },
        { status: 429, headers: NO_STORE_HEADERS }
      );
      res.cookies.delete({ name: ADMIN_OTP_PENDING_COOKIE, path: "/" });
      return res;
    }

    const remaining = challenge.maxAttempts - nextAttempts;
    return NextResponse.json(
      {
        ok: false,
        error: `Incorrect verification code. ${remaining} ${remaining === 1 ? "attempt" : "attempts"} remaining.`,
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  // Atomic single-use OTP consumption + session creation
  const sessionId = crypto.randomUUID();
  const nowMs = now.getTime();
  const lifetimeMs = challenge.rememberMe
    ? ADMIN_REMEMBER_ME_DAYS * 24 * 60 * 60 * 1000
    : getAdminMaxHours() * 60 * 60 * 1000;
  const expiresAt = new Date(nowMs + lifetimeMs);
  const userAgent = (req.headers.get("user-agent") || "").slice(0, 255) || null;

  const consumed = await prisma.$transaction(async (tx) => {
    const updated = await tx.adminOtp.updateMany({
      where: {
        id: challenge.id,
        usedAt: null,
        revoked: false,
      },
      data: { usedAt: now },
    });

    if (updated.count !== 1) {
      return false;
    }

    await tx.admin.update({
      where: { id: challenge.admin.id },
      data: {
        lastLoginAt: now,
        emailVerified: true,
      },
    });

    await tx.adminSession.create({
      data: {
        id: sessionId,
        adminId: challenge.admin.id,
        rememberMe: challenge.rememberMe,
        ipAddress: clientIp,
        userAgent,
        issuedAt: now,
        lastActiveAt: now,
        expiresAt,
      },
    });

    return true;
  });

  if (!consumed) {
    return NextResponse.json(
      {
        ok: false,
        error: "This verification code has already been used.",
        code: "OTP_USED",
      },
      { status: 409, headers: NO_STORE_HEADERS }
    );
  }

  await resetRateLimit(`login:email:${challenge.admin.email}`);

  const sessionToken = await signAdminSessionToken({
    sid: sessionId,
    aid: challenge.admin.id,
    role: challenge.admin.role,
    rememberMe: challenge.rememberMe,
    iat: nowMs,
    lastActive: nowMs,
    exp: expiresAt.getTime(),
  });

  await logSecurityEvent({
    adminEmail: challenge.admin.email,
    action: "ADMIN_LOGIN",
    entityType: "AdminSession",
    entityId: sessionId,
    details: { ip: clientIp, rememberMe: challenge.rememberMe },
  });

  const res = NextResponse.json(
    { ok: true, redirectTo: "/admin" },
    { headers: NO_STORE_HEADERS }
  );

  res.cookies.set(
    ADMIN_SESSION_COOKIE,
    sessionToken,
    getAdminSessionCookieOptions(challenge.rememberMe, expiresAt)
  );
  res.cookies.delete({ name: ADMIN_OTP_PENDING_COOKIE, path: "/" });

  return res;
}

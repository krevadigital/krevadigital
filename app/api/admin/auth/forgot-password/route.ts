import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AdminStatus, PasswordTokenPurpose } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logSecurityEvent } from "@/lib/auth";
import { getAppUrl } from "@/lib/env";
import { sendAdminPasswordResetEmail } from "@/lib/email";
import {
  assertSameOrigin,
  checkAndConsumeRateLimit,
  generateOpaqueToken,
  getClientIp,
  hashOpaqueToken,
} from "@/lib/admin-security";

const forgotSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(255),
});

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
};

const GENERIC_SUCCESS_MESSAGE =
  "If an active administrator account is registered with that email, password reset instructions have been sent.";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json(
      { ok: false, error: "Invalid request origin." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const clientIp = getClientIp(req);
  const ipRate = await checkAndConsumeRateLimit({
    key: `forgot:ip:${clientIp}`,
    maxAttempts: 10,
    windowMs: 15 * 60 * 1000,
    blockDurationMs: 15 * 60 * 1000,
  });

  if (!ipRate.allowed) {
    return NextResponse.json(
      {
        ok: false,
        error: "Too many password reset requests. Please try again later.",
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
  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message || "Please enter a valid email.",
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const emailRate = await checkAndConsumeRateLimit({
    key: `forgot:email:${normalizedEmail}`,
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000,
    blockDurationMs: 15 * 60 * 1000,
  });

  if (!emailRate.allowed) {
    // Still return generic success so attackers cannot probe account existence via rate limits
    return NextResponse.json(
      { ok: true, message: GENERIC_SUCCESS_MESSAGE },
      { headers: NO_STORE_HEADERS }
    );
  }

  const admin = await prisma.admin.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, name: true, email: true, status: true },
  });

  if (admin && admin.status === AdminStatus.ACTIVE) {
    const rawToken = generateOpaqueToken(32);
    const tokenHash = hashOpaqueToken(rawToken);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);

    await prisma.passwordResetToken.updateMany({
      where: {
        adminId: admin.id,
        purpose: PasswordTokenPurpose.PASSWORD_RESET,
        usedAt: null,
      },
      data: { usedAt: now },
    });

    await prisma.passwordResetToken.create({
      data: {
        adminId: admin.id,
        tokenHash,
        purpose: PasswordTokenPurpose.PASSWORD_RESET,
        expiresAt,
      },
    });

    const resetUrl = `${getAppUrl()}/admin/reset-password?token=${encodeURIComponent(rawToken)}`;
    await sendAdminPasswordResetEmail({
      to: admin.email,
      name: admin.name,
      resetUrl,
      expiresMinutes: 15,
    });

    await logSecurityEvent({
      adminEmail: admin.email,
      action: "ADMIN_PASSWORD_RESET_REQUESTED",
      entityType: "Admin",
      entityId: admin.id,
      details: { ip: clientIp },
    });
  }

  return NextResponse.json(
    { ok: true, message: GENERIC_SUCCESS_MESSAGE },
    { headers: NO_STORE_HEADERS }
  );
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AdminStatus, PasswordTokenPurpose } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logSecurityEvent } from "@/lib/auth";
import {
  assertSameOrigin,
  checkAndConsumeRateLimit,
  getClientIp,
  hashOpaqueToken,
  hashPassword,
  strongPasswordSchema,
} from "@/lib/admin-security";

const setupSchema = z
  .object({
    token: z.string().trim().min(32, "Invalid setup token"),
    password: strongPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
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
    key: `setup-pw:ip:${clientIp}`,
    maxAttempts: 12,
    windowMs: 15 * 60 * 1000,
    blockDurationMs: 15 * 60 * 1000,
  });

  if (!ipRate.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many attempts. Please try again later." },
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
  const parsed = setupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message || "Invalid account setup input.",
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const tokenHash = hashOpaqueToken(parsed.data.token);
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { admin: true },
  });

  const now = new Date();
  if (
    !record ||
    record.purpose !== PasswordTokenPurpose.INVITE_SETUP ||
    record.usedAt !== null ||
    record.expiresAt.getTime() <= now.getTime() ||
    record.admin.status !== AdminStatus.ACTIVE
  ) {
    return NextResponse.json(
      {
        ok: false,
        error: "This invitation setup link is invalid or has expired.",
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const newPasswordHash = await hashPassword(parsed.data.password);

  const updated = await prisma.$transaction(async (tx) => {
    const claimed = await tx.passwordResetToken.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: now },
    });

    if (claimed.count !== 1) return false;

    await tx.admin.update({
      where: { id: record.adminId },
      data: {
        password: newPasswordHash,
        emailVerified: true,
      },
    });

    await tx.passwordResetToken.updateMany({
      where: {
        adminId: record.adminId,
        purpose: PasswordTokenPurpose.INVITE_SETUP,
        usedAt: null,
      },
      data: { usedAt: now },
    });

    return true;
  });

  if (!updated) {
    return NextResponse.json(
      { ok: false, error: "This setup link has already been used." },
      { status: 409, headers: NO_STORE_HEADERS }
    );
  }

  await logSecurityEvent({
    adminEmail: record.admin.email,
    action: "ADMIN_ACCOUNT_SETUP_COMPLETED",
    entityType: "Admin",
    entityId: record.admin.id,
    details: { ip: clientIp },
  });

  return NextResponse.json(
    { ok: true, redirectTo: "/admin/login?reason=setup_complete" },
    { headers: NO_STORE_HEADERS }
  );
}

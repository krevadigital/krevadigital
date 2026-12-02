"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logAdminActivity, requireAdminAuth } from "@/lib/auth";
import {
  hashPassword,
  strongPasswordSchema,
  verifyPassword,
} from "@/lib/admin-security";

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be 80 characters or fewer"),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  });

export async function updateOwnProfile(input: { name: string }) {
  const currentAdmin = await requireAdminAuth(
    [AdminRole.SUPER_ADMIN, AdminRole.ADMIN],
    { redirectOnFail: false }
  );

  const parsed = updateProfileSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid profile name.");
  }

  const updated = await prisma.admin.update({
    where: { id: currentAdmin.id },
    data: { name: parsed.data.name },
    select: { id: true, name: true },
  });

  await logAdminActivity("ADMIN_PROFILE_UPDATED", "Admin", updated.id, {
    name: updated.name,
  });

  revalidatePath("/admin", "layout");
  revalidatePath("/admin/profile");

  return { success: true, name: updated.name };
}

export async function changeOwnPassword(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const currentAdmin = await requireAdminAuth(
    [AdminRole.SUPER_ADMIN, AdminRole.ADMIN],
    { redirectOnFail: false }
  );

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message || "Invalid password update request."
    );
  }

  const record = await prisma.admin.findUnique({
    where: { id: currentAdmin.id },
    select: { id: true, password: true },
  });

  if (!record) {
    throw new Error("Administrator account not found.");
  }

  const currentValid = await verifyPassword(
    parsed.data.currentPassword,
    record.password
  );
  if (!currentValid) {
    throw new Error("Current password is incorrect.");
  }

  if (parsed.data.currentPassword === parsed.data.newPassword) {
    throw new Error("New password must be different from your current password.");
  }

  const newHash = await hashPassword(parsed.data.newPassword);
  const now = new Date();

  await prisma.$transaction([
    prisma.admin.update({
      where: { id: currentAdmin.id },
      data: { password: newHash },
    }),
    // Revoke all other active sessions so compromised devices lose access
    prisma.adminSession.updateMany({
      where: {
        adminId: currentAdmin.id,
        id: { not: currentAdmin.sessionId },
        revokedAt: null,
      },
      data: {
        revokedAt: now,
        revokeReason: "PASSWORD_CHANGED",
      },
    }),
  ]);

  await logAdminActivity("ADMIN_PASSWORD_CHANGED", "Admin", currentAdmin.id);

  return { success: true };
}

export async function toggleOwnOtp(enabled: boolean) {
  const currentAdmin = await requireAdminAuth(
    [AdminRole.SUPER_ADMIN, AdminRole.ADMIN],
    { redirectOnFail: false }
  );

  const parsed = z.boolean().safeParse(enabled);
  if (!parsed.success) {
    throw new Error("Invalid OTP setting value.");
  }

  const updated = await prisma.admin.update({
    where: { id: currentAdmin.id },
    data: { otpEnabled: parsed.data },
    select: { id: true, otpEnabled: true },
  });

  await logAdminActivity(
    updated.otpEnabled ? "ADMIN_OTP_ENABLED" : "ADMIN_OTP_DISABLED",
    "Admin",
    updated.id,
    { otpEnabled: updated.otpEnabled }
  );

  revalidatePath("/admin/profile");
  revalidatePath("/admin/admins");

  return { success: true, otpEnabled: updated.otpEnabled };
}

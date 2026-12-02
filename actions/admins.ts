"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  AdminRole,
  AdminStatus,
  PasswordTokenPurpose,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logAdminActivity, requireAdminAuth } from "@/lib/auth";
import { getAppUrl } from "@/lib/env";
import {
  sendAdminInviteEmail,
  sendAdminPasswordResetEmail,
} from "@/lib/email";
import {
  generateOpaqueToken,
  generateTemporaryPassword,
  hashOpaqueToken,
  hashPassword,
  strongPasswordSchema,
} from "@/lib/admin-security";

export interface AdminRecordDTO {
  id: string;
  name: string;
  email: string;
  profileImage: string | null;
  role: AdminRole;
  status: AdminStatus;
  emailVerified: boolean;
  otpEnabled: boolean;
  createdBy: { id: string; name: string; email: string } | null;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

const createAdminSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(80, "Name must be 80 characters or fewer"),
    email: z
      .string()
      .trim()
      .email("Please enter a valid email address")
      .max(255),
    role: z.nativeEnum(AdminRole).default(AdminRole.ADMIN),
    authorizeSuperAdmin: z.boolean().default(false),
    passwordMode: z.enum(["generate", "manual"]).default("generate"),
    initialPassword: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.role === AdminRole.SUPER_ADMIN && !data.authorizeSuperAdmin) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Creating a SUPER_ADMIN requires explicit authorization.",
        path: ["authorizeSuperAdmin"],
      });
    }
    if (data.passwordMode === "manual") {
      const pwCheck = strongPasswordSchema.safeParse(data.initialPassword || "");
      if (!pwCheck.success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            pwCheck.error.issues[0]?.message ||
            "Initial password does not meet security requirements.",
          path: ["initialPassword"],
        });
      }
    }
  });

const updateAdminSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(80, "Name must be 80 characters or fewer"),
    email: z
      .string()
      .trim()
      .email("Please enter a valid email address")
      .max(255),
    role: z.nativeEnum(AdminRole),
    authorizeSuperAdmin: z.boolean().default(false),
  });

const setPasswordSchema = z.object({
  mode: z.enum(["send_link", "set_password"]),
  newPassword: z.string().optional(),
});

function toAdminDTO(row: {
  id: string;
  name: string;
  email: string;
  profileImage: string | null;
  role: AdminRole;
  status: AdminStatus;
  emailVerified: boolean;
  otpEnabled: boolean;
  createdBy: { id: string; name: string; email: string } | null;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
}): AdminRecordDTO {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    profileImage: row.profileImage,
    role: row.role,
    status: row.status,
    emailVerified: row.emailVerified,
    otpEnabled: row.otpEnabled,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    lastLoginAt: row.lastLoginAt ? row.lastLoginAt.toISOString() : null,
  };
}

export async function listAdmins(): Promise<AdminRecordDTO[]> {
  await requireAdminAuth([AdminRole.SUPER_ADMIN], { redirectOnFail: false });

  const admins = await prisma.admin.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      email: true,
      profileImage: true,
      role: true,
      status: true,
      emailVerified: true,
      otpEnabled: true,
      createdAt: true,
      updatedAt: true,
      lastLoginAt: true,
      createdBy: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  return admins.map(toAdminDTO);
}

export async function createAdmin(input: z.input<typeof createAdminSchema>) {
  const currentAdmin = await requireAdminAuth([AdminRole.SUPER_ADMIN], {
    redirectOnFail: false,
  });

  const parsed = createAdminSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message || "Invalid administrator details."
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const existing = await prisma.admin.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existing) {
    throw new Error("An administrator with this email already exists.");
  }

  const plainPassword =
    parsed.data.passwordMode === "generate"
      ? generateTemporaryPassword(16)
      : (parsed.data.initialPassword as string);

  const hashedPassword = await hashPassword(plainPassword);
  const rawInviteToken = generateOpaqueToken(32);
  const inviteTokenHash = hashOpaqueToken(rawInviteToken);
  const inviteExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const created = await prisma.$transaction(async (tx) => {
    const admin = await tx.admin.create({
      data: {
        name: parsed.data.name,
        email: normalizedEmail,
        password: hashedPassword,
        role: parsed.data.role,
        status: AdminStatus.ACTIVE,
        emailVerified: false,
        createdById: currentAdmin.id,
      },
      select: {
        id: true,
        name: true,
        email: true,
        profileImage: true,
        role: true,
        status: true,
        emailVerified: true,
        otpEnabled: true,
        createdAt: true,
        updatedAt: true,
        lastLoginAt: true,
        createdBy: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    await tx.passwordResetToken.create({
      data: {
        adminId: admin.id,
        tokenHash: inviteTokenHash,
        purpose: PasswordTokenPurpose.INVITE_SETUP,
        expiresAt: inviteExpiresAt,
      },
    });

    return admin;
  });

  const setupUrl = `${getAppUrl()}/admin/setup-password?token=${encodeURIComponent(rawInviteToken)}`;
  const emailResult = await sendAdminInviteEmail({
    to: created.email,
    name: created.name,
    role: created.role,
    invitedByName: currentAdmin.name,
    setupUrl,
    expiresHours: 24,
  });

  await logAdminActivity("ADMIN_CREATED", "Admin", created.id, {
    createdEmail: created.email,
    role: created.role,
    emailSent: emailResult.success,
  });

  revalidatePath("/admin/admins");

  return {
    success: true,
    admin: toAdminDTO(created),
    temporaryPassword:
      parsed.data.passwordMode === "generate" ? plainPassword : null,
    emailSent: emailResult.success,
    emailError: emailResult.error || null,
  };
}

export async function updateAdmin(
  id: string,
  input: z.input<typeof updateAdminSchema>
) {
  const currentAdmin = await requireAdminAuth([AdminRole.SUPER_ADMIN], {
    redirectOnFail: false,
  });

  const parsed = updateAdminSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message || "Invalid administrator details."
    );
  }

  const target = await prisma.admin.findUnique({
    where: { id },
  });

  if (!target) {
    throw new Error("Administrator not found.");
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  if (normalizedEmail !== target.email) {
    const emailConflict = await prisma.admin.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });
    if (emailConflict) {
      throw new Error("Another administrator already uses that email.");
    }
  }

  // Enforce explicit authorization when promoting ADMIN -> SUPER_ADMIN
  if (
    target.role !== AdminRole.SUPER_ADMIN &&
    parsed.data.role === AdminRole.SUPER_ADMIN &&
    !parsed.data.authorizeSuperAdmin
  ) {
    throw new Error("Promoting an administrator to SUPER_ADMIN requires explicit authorization.");
  }

  // Prevent demoting self or demoting the last active SUPER_ADMIN
  if (
    target.role === AdminRole.SUPER_ADMIN &&
    parsed.data.role !== AdminRole.SUPER_ADMIN
  ) {
    if (target.id === currentAdmin.id) {
      throw new Error("You cannot demote your own Super Admin role.");
    }
    const otherActiveSuperAdmins = await prisma.admin.count({
      where: {
        id: { not: target.id },
        role: AdminRole.SUPER_ADMIN,
        status: AdminStatus.ACTIVE,
      },
    });
    if (otherActiveSuperAdmins === 0) {
      throw new Error("Cannot demote the last active Super Admin.");
    }
  }

  const emailChanged = normalizedEmail !== target.email;

  const updated = await prisma.admin.update({
    where: { id },
    data: {
      name: parsed.data.name,
      email: normalizedEmail,
      role: parsed.data.role,
      ...(emailChanged ? { emailVerified: false } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      profileImage: true,
      role: true,
      status: true,
      emailVerified: true,
      otpEnabled: true,
      createdAt: true,
      updatedAt: true,
      lastLoginAt: true,
      createdBy: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  await logAdminActivity("ADMIN_UPDATED", "Admin", updated.id, {
    targetEmail: updated.email,
    role: updated.role,
    emailChanged,
  });

  revalidatePath("/admin/admins");
  revalidatePath("/admin");

  return { success: true, admin: toAdminDTO(updated) };
}

export async function toggleAdminStatus(id: string, nextStatus: AdminStatus) {
  const currentAdmin = await requireAdminAuth([AdminRole.SUPER_ADMIN], {
    redirectOnFail: false,
  });

  if (id === currentAdmin.id && nextStatus === AdminStatus.DISABLED) {
    throw new Error("You cannot deactivate your own account.");
  }

  const target = await prisma.admin.findUnique({
    where: { id },
  });

  if (!target) {
    throw new Error("Administrator not found.");
  }

  if (
    nextStatus === AdminStatus.DISABLED &&
    target.role === AdminRole.SUPER_ADMIN
  ) {
    const otherActiveSuperAdmins = await prisma.admin.count({
      where: {
        id: { not: target.id },
        role: AdminRole.SUPER_ADMIN,
        status: AdminStatus.ACTIVE,
      },
    });
    if (otherActiveSuperAdmins === 0) {
      throw new Error("Cannot deactivate the last active Super Admin.");
    }
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const admin = await tx.admin.update({
      where: { id },
      data: { status: nextStatus },
      select: {
        id: true,
        name: true,
        email: true,
        profileImage: true,
        role: true,
        status: true,
        emailVerified: true,
        otpEnabled: true,
        createdAt: true,
        updatedAt: true,
        lastLoginAt: true,
        createdBy: {
          select: { id: true, name: true, email: true },
        },
      },
    });

    if (nextStatus === AdminStatus.DISABLED) {
      await tx.adminSession.updateMany({
        where: { adminId: id, revokedAt: null },
        data: { revokedAt: now, revokeReason: "ACCOUNT_DISABLED" },
      });
      await tx.adminOtp.updateMany({
        where: { adminId: id, usedAt: null, revoked: false },
        data: { revoked: true },
      });
    }

    return admin;
  });

  await logAdminActivity(
    nextStatus === AdminStatus.DISABLED
      ? "ADMIN_DEACTIVATED"
      : "ADMIN_ACTIVATED",
    "Admin",
    updated.id,
    { targetEmail: updated.email }
  );

  revalidatePath("/admin/admins");
  return { success: true, admin: toAdminDTO(updated) };
}

export async function deleteAdmin(id: string) {
  const currentAdmin = await requireAdminAuth([AdminRole.SUPER_ADMIN], {
    redirectOnFail: false,
  });

  if (id === currentAdmin.id) {
    throw new Error("You cannot delete your own administrator account.");
  }

  const target = await prisma.admin.findUnique({
    where: { id },
  });

  if (!target) {
    throw new Error("Administrator not found.");
  }

  if (target.role === AdminRole.SUPER_ADMIN) {
    const otherActiveSuperAdmins = await prisma.admin.count({
      where: {
        id: { not: target.id },
        role: AdminRole.SUPER_ADMIN,
        status: AdminStatus.ACTIVE,
      },
    });
    if (otherActiveSuperAdmins === 0) {
      throw new Error("Cannot delete the last active Super Admin.");
    }
  }

  await prisma.admin.delete({ where: { id } });

  await logAdminActivity("ADMIN_DELETED", "Admin", id, {
    deletedEmail: target.email,
    deletedRole: target.role,
  });

  revalidatePath("/admin/admins");
  return { success: true };
}

export async function resetAdminPassword(
  id: string,
  input: z.input<typeof setPasswordSchema>
) {
  await requireAdminAuth([AdminRole.SUPER_ADMIN], {
    redirectOnFail: false,
  });

  const parsed = setPasswordSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error("Invalid password reset request.");
  }

  const target = await prisma.admin.findUnique({ where: { id } });
  if (!target) {
    throw new Error("Administrator not found.");
  }

  const now = new Date();

  if (parsed.data.mode === "send_link") {
    if (target.status !== AdminStatus.ACTIVE) {
      throw new Error("Activate the account before sending a reset email.");
    }

    const rawToken = generateOpaqueToken(32);
    const tokenHash = hashOpaqueToken(rawToken);
    const expiresAt = new Date(now.getTime() + 15 * 60 * 1000);

    await prisma.$transaction([
      prisma.passwordResetToken.updateMany({
        where: {
          adminId: target.id,
          purpose: PasswordTokenPurpose.PASSWORD_RESET,
          usedAt: null,
        },
        data: { usedAt: now },
      }),
      prisma.passwordResetToken.create({
        data: {
          adminId: target.id,
          tokenHash,
          purpose: PasswordTokenPurpose.PASSWORD_RESET,
          expiresAt,
        },
      }),
    ]);

    const resetUrl = `${getAppUrl()}/admin/reset-password?token=${encodeURIComponent(rawToken)}`;
    const mailResult = await sendAdminPasswordResetEmail({
      to: target.email,
      name: target.name,
      resetUrl,
      expiresMinutes: 15,
    });

    if (!mailResult.success) {
      throw new Error(
        mailResult.error || "Failed to deliver password reset email."
      );
    }

    await logAdminActivity("ADMIN_RESET_LINK_SENT", "Admin", target.id, {
      targetEmail: target.email,
    });

    return {
      success: true,
      message: `Password reset instructions sent to ${target.email}.`,
    };
  }

  const pwCheck = strongPasswordSchema.safeParse(parsed.data.newPassword || "");
  if (!pwCheck.success) {
    throw new Error(
      pwCheck.error.issues[0]?.message ||
        "New password does not meet security requirements."
    );
  }

  const hashedPassword = await hashPassword(pwCheck.data);

  await prisma.$transaction([
    prisma.admin.update({
      where: { id: target.id },
      data: { password: hashedPassword },
    }),
    prisma.adminSession.updateMany({
      where: { adminId: target.id, revokedAt: null },
      data: { revokedAt: now, revokeReason: "PASSWORD_RESET_BY_SUPER_ADMIN" },
    }),
  ]);

  await logAdminActivity("ADMIN_PASSWORD_RESET_BY_SUPER_ADMIN", "Admin", target.id, {
    targetEmail: target.email,
  });

  return {
    success: true,
    message: `Password updated for ${target.email}. Active sessions were invalidated.`,
  };
}

export async function resendAdminInvitation(id: string) {
  const currentAdmin = await requireAdminAuth([AdminRole.SUPER_ADMIN], {
    redirectOnFail: false,
  });

  const target = await prisma.admin.findUnique({ where: { id } });
  if (!target) {
    throw new Error("Administrator not found.");
  }

  if (target.status !== AdminStatus.ACTIVE) {
    throw new Error("Cannot send invitation to a disabled administrator.");
  }

  const now = new Date();
  const rawInviteToken = generateOpaqueToken(32);
  const inviteTokenHash = hashOpaqueToken(rawInviteToken);
  const inviteExpiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  await prisma.$transaction([
    prisma.passwordResetToken.updateMany({
      where: {
        adminId: target.id,
        purpose: PasswordTokenPurpose.INVITE_SETUP,
        usedAt: null,
      },
      data: { usedAt: now },
    }),
    prisma.passwordResetToken.create({
      data: {
        adminId: target.id,
        tokenHash: inviteTokenHash,
        purpose: PasswordTokenPurpose.INVITE_SETUP,
        expiresAt: inviteExpiresAt,
      },
    }),
  ]);

  const setupUrl = `${getAppUrl()}/admin/setup-password?token=${encodeURIComponent(rawInviteToken)}`;
  const emailResult = await sendAdminInviteEmail({
    to: target.email,
    name: target.name,
    role: target.role,
    invitedByName: currentAdmin.name,
    setupUrl,
    expiresHours: 24,
  });

  if (!emailResult.success) {
    throw new Error(emailResult.error || "Failed to send invitation email.");
  }

  await logAdminActivity("ADMIN_INVITATION_RESENT", "Admin", target.id, {
    targetEmail: target.email,
  });

  return {
    success: true,
    message: `Invitation email sent to ${target.email}.`,
  };
}

export async function toggleAdminOtp(id: string, otpEnabled: boolean) {
  await requireAdminAuth([AdminRole.SUPER_ADMIN], {
    redirectOnFail: false,
  });

  const target = await prisma.admin.findUnique({ where: { id } });
  if (!target) {
    throw new Error("Administrator not found.");
  }

  const updated = await prisma.admin.update({
    where: { id },
    data: { otpEnabled: Boolean(otpEnabled) },
    select: {
      id: true,
      name: true,
      email: true,
      profileImage: true,
      role: true,
      status: true,
      emailVerified: true,
      otpEnabled: true,
      createdAt: true,
      updatedAt: true,
      lastLoginAt: true,
      createdBy: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  await logAdminActivity(
    updated.otpEnabled ? "ADMIN_OTP_ENABLED" : "ADMIN_OTP_DISABLED",
    "Admin",
    updated.id,
    { targetEmail: updated.email, otpEnabled: updated.otpEnabled }
  );

  revalidatePath("/admin/admins");
  revalidatePath("/admin/profile");
  return { success: true, admin: toAdminDTO(updated) };
}

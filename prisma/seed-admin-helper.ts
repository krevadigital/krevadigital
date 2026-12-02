import bcrypt from "bcryptjs";
import { AdminRole, AdminStatus, type PrismaClient } from "@prisma/client";

export interface SeedSuperAdminResult {
  created: boolean;
  skippedReason?: string;
  email?: string;
}

export async function seedInitialSuperAdmin(
  prisma: PrismaClient,
  options: { requireEnv?: boolean } = {}
): Promise<SeedSuperAdminResult> {
  const name = (process.env.INITIAL_SUPER_ADMIN_NAME || "KREVA Super Admin").trim();
  const email = process.env.INITIAL_SUPER_ADMIN_EMAIL?.trim().toLowerCase() || "";
  const password = process.env.INITIAL_SUPER_ADMIN_PASSWORD || "";

  if (!email || !password) {
    if (options.requireEnv) {
      throw new Error(
        "INITIAL_SUPER_ADMIN_EMAIL and INITIAL_SUPER_ADMIN_PASSWORD must be set in environment variables."
      );
    }
    return {
      created: false,
      skippedReason: "INITIAL_SUPER_ADMIN_EMAIL or INITIAL_SUPER_ADMIN_PASSWORD not configured",
    };
  }

  if (password.length < 8) {
    throw new Error("INITIAL_SUPER_ADMIN_PASSWORD must be at least 8 characters long.");
  }

  const existingSuperAdmin = await prisma.admin.findFirst({
    where: { role: AdminRole.SUPER_ADMIN },
    select: { id: true, email: true },
  });

  if (existingSuperAdmin) {
    return {
      created: false,
      skippedReason: `SUPER_ADMIN already exists (${existingSuperAdmin.email})`,
      email: existingSuperAdmin.email,
    };
  }

  const existingEmail = await prisma.admin.findUnique({
    where: { email },
    select: { id: true, email: true },
  });

  if (existingEmail) {
    return {
      created: false,
      skippedReason: `Admin account already exists for ${existingEmail.email}`,
      email: existingEmail.email,
    };
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const created = await prisma.admin.create({
    data: {
      name: name || "KREVA Super Admin",
      email,
      password: hashedPassword,
      role: AdminRole.SUPER_ADMIN,
      status: AdminStatus.ACTIVE,
      emailVerified: true,
      createdById: null,
    },
    select: {
      id: true,
      email: true,
      role: true,
    },
  });

  return {
    created: true,
    email: created.email,
  };
}

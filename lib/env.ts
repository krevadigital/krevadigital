import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .url()
    .default("postgresql://postgres:postgres@localhost:5432/kreva_digital?schema=public"),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1).default("pk_test_sample"),
  CLERK_SECRET_KEY: z.string().min(1).default("sk_test_sample"),
  NEXT_PUBLIC_CLERK_SIGN_IN_URL: z.string().default("/admin/login"),
  NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL: z.string().default("/admin"),
  ADMIN_EMAILS: z.string().default("admin@krevadigital.com"),
  ADMIN_GATE_SECRET: z.string().min(16).optional(),
  ADMIN_IDLE_MINUTES: z.coerce.number().int().min(1).max(240).default(20),
  ADMIN_MAX_HOURS: z.coerce.number().int().min(1).max(72).default(8),
  NEXT_PUBLIC_APP_URL: z.string().url().default("https://krevadigital.vercel.app"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success && process.env.NODE_ENV === "production") {
  console.error("❌ Invalid environment variables:", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment configuration");
}

export const env = parsed.success ? parsed.data : envSchema.parse({});

export function getAdminEmailList(): string[] {
  const raw = process.env.ADMIN_EMAILS || env.ADMIN_EMAILS || "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isEmailAllowedAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  const list = getAdminEmailList();
  return list.includes(email.trim().toLowerCase());
}

export function getAdminIdleMinutes(): number {
  const raw = Number(process.env.ADMIN_IDLE_MINUTES ?? env.ADMIN_IDLE_MINUTES ?? 20);
  if (!Number.isFinite(raw) || raw < 1) return 20;
  return Math.min(240, Math.floor(raw));
}

export function getAdminMaxHours(): number {
  const raw = Number(process.env.ADMIN_MAX_HOURS ?? env.ADMIN_MAX_HOURS ?? 8);
  if (!Number.isFinite(raw) || raw < 1) return 8;
  return Math.min(72, Math.floor(raw));
}

export function getAdminGateSecretValue(): string {
  const explicit = process.env.ADMIN_GATE_SECRET || env.ADMIN_GATE_SECRET;
  if (explicit && explicit.trim().length >= 16) {
    return explicit.trim();
  }
  const clerkSecret = process.env.CLERK_SECRET_KEY || env.CLERK_SECRET_KEY;
  if (clerkSecret && clerkSecret !== "sk_test_sample") {
    return `${clerkSecret}:kreva-admin-gate-v1`;
  }
  if (process.env.VERCEL_ENV === "production") {
    throw new Error("ADMIN_GATE_SECRET must be set (min 32 chars) in production");
  }
  return "kreva-local-dev-gate-secret-change-in-production";
}

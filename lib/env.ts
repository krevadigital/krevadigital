import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .url()
    .default("postgresql://postgres:postgres@localhost:5432/kreva_digital?schema=public"),
  SESSION_SECRET: z.string().min(16).optional(),
  OTP_SECRET: z.string().min(16).optional(),
  ADMIN_GATE_SECRET: z.string().min(16).optional(),
  ADMIN_IDLE_MINUTES: z.coerce.number().int().min(1).max(240).default(20),
  ADMIN_MAX_HOURS: z.coerce.number().int().min(1).max(72).default(8),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
});

const parsed = envSchema.safeParse(process.env);

export const env = parsed.success ? parsed.data : envSchema.parse({});

export function getAppUrl(): string {
  const raw = process.env.NEXT_PUBLIC_APP_URL || env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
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

export function getSessionSecretValue(): string {
  const explicit =
    process.env.SESSION_SECRET ||
    process.env.ADMIN_GATE_SECRET ||
    env.SESSION_SECRET ||
    env.ADMIN_GATE_SECRET;

  if (explicit && explicit.trim().length >= 16) {
    return explicit.trim();
  }

  if (process.env.VERCEL_ENV === "production") {
    throw new Error("SESSION_SECRET must be set (min 32 chars) in production");
  }

  return "kreva-local-dev-session-secret-change-in-production";
}

export function getOtpSecretValue(): string {
  const explicit = process.env.OTP_SECRET || env.OTP_SECRET;
  if (explicit && explicit.trim().length >= 16) {
    return explicit.trim();
  }
  return `${getSessionSecretValue()}:kreva-otp-v1`;
}

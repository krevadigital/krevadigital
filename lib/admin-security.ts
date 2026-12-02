import "server-only";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getOtpSecretValue } from "@/lib/env";

const BCRYPT_ROUNDS = 12;

// Precomputed valid bcrypt hash used to equalize timing when an account doesn't exist
const DUMMY_PASSWORD_HASH =
  "$2b$12$C6UzMDM.H6dfI/f/IKcEeO7H8w2P0nR8hN6J.Y1e7yO6n6B3H1u6a";

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long")
  .max(128, "Password must be 128 characters or fewer")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter")
  .regex(/[a-z]/, "Password must include at least one lowercase letter")
  .regex(/[0-9]/, "Password must include at least one number")
  .regex(/[^A-Za-z0-9]/, "Password must include at least one special character");

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  plainPassword: string,
  hashedPassword: string | null | undefined
): Promise<boolean> {
  if (!hashedPassword) {
    await bcrypt.compare(plainPassword, DUMMY_PASSWORD_HASH);
    return false;
  }
  return bcrypt.compare(plainPassword, hashedPassword);
}

export function generateTemporaryPassword(length = 16): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const special = "!@#$%^&*()-_=+";
  const all = upper + lower + digits + special;

  const chars = [
    upper[crypto.randomInt(0, upper.length)],
    lower[crypto.randomInt(0, lower.length)],
    digits[crypto.randomInt(0, digits.length)],
    special[crypto.randomInt(0, special.length)],
  ];

  for (let i = chars.length; i < length; i += 1) {
    chars.push(all[crypto.randomInt(0, all.length)]);
  }

  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join("");
}

export function generateSixDigitOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function hashOtp(otp: string, challengeId: string): string {
  const secret = getOtpSecretValue();
  return crypto
    .createHmac("sha256", secret)
    .update(`${challengeId}:${otp.trim()}`)
    .digest("hex");
}

export function verifyOtpHash(
  otp: string,
  challengeId: string,
  expectedHash: string
): boolean {
  const computed = hashOtp(otp, challengeId);
  const a = Buffer.from(computed, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function hashOpaqueToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken.trim()).digest("hex");
}

export function maskEmailAddress(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "***";
  if (local.length <= 2) {
    return `${local[0]}***@${domain}`;
  }
  return `${local.slice(0, 2)}${"*".repeat(Math.min(5, local.length - 2))}@${domain}`;
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp.slice(0, 64);
  return "local";
}

export function assertSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!origin || !host) {
    // Allow non-browser or same-origin requests without Origin header when Sec-Fetch-Site isn't cross-site
    const fetchSite = req.headers.get("sec-fetch-site");
    if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site" && fetchSite !== "none") {
      return false;
    }
    return true;
  }

  try {
    const originHost = new URL(origin).host.toLowerCase();
    return originHost === host.toLowerCase();
  } catch {
    return false;
  }
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
}

/**
 * Persistent PostgreSQL-backed rate limiter so brute-force protections survive
 * serverless cold starts and process restarts.
 */
export async function checkAndConsumeRateLimit(params: {
  key: string;
  maxAttempts: number;
  windowMs: number;
  blockDurationMs?: number;
}): Promise<RateLimitResult> {
  const now = new Date();
  const nowMs = now.getTime();
  const blockMs = params.blockDurationMs ?? params.windowMs;

  try {
    const existing = await prisma.authRateLimit.findUnique({
      where: { key: params.key },
    });

    if (!existing) {
      await prisma.authRateLimit.create({
        data: {
          key: params.key,
          count: 1,
          windowStart: now,
          blockedUntil: null,
        },
      });
      return {
        allowed: true,
        retryAfterSeconds: 0,
        remaining: Math.max(0, params.maxAttempts - 1),
      };
    }

    if (existing.blockedUntil && existing.blockedUntil.getTime() > nowMs) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((existing.blockedUntil.getTime() - nowMs) / 1000)
      );
      return { allowed: false, retryAfterSeconds, remaining: 0 };
    }

    const windowExpired =
      nowMs - existing.windowStart.getTime() >= params.windowMs;

    if (windowExpired) {
      await prisma.authRateLimit.update({
        where: { key: params.key },
        data: {
          count: 1,
          windowStart: now,
          blockedUntil: null,
        },
      });
      return {
        allowed: true,
        retryAfterSeconds: 0,
        remaining: Math.max(0, params.maxAttempts - 1),
      };
    }

    const nextCount = existing.count + 1;
    if (nextCount > params.maxAttempts) {
      const blockedUntil = new Date(nowMs + blockMs);
      await prisma.authRateLimit.update({
        where: { key: params.key },
        data: {
          count: nextCount,
          blockedUntil,
        },
      });
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil(blockMs / 1000)),
        remaining: 0,
      };
    }

    await prisma.authRateLimit.update({
      where: { key: params.key },
      data: { count: nextCount },
    });

    return {
      allowed: true,
      retryAfterSeconds: 0,
      remaining: Math.max(0, params.maxAttempts - nextCount),
    };
  } catch (err) {
    console.error("Rate limit store error:", err);
    return { allowed: true, retryAfterSeconds: 0, remaining: 1 };
  }
}

export async function resetRateLimit(key: string): Promise<void> {
  try {
    await prisma.authRateLimit.deleteMany({ where: { key } });
  } catch {
    // Best-effort cleanup
  }
}

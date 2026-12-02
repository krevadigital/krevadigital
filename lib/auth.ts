import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminRole, AdminStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAdminIdleMinutes } from "@/lib/env";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_REFRESH_INTERVAL_MS,
  getAdminSessionCookieOptions,
  signAdminSessionToken,
  verifyAdminSessionToken,
} from "@/lib/admin-session-token";

export interface AuthenticatedAdmin {
  id: string;
  sessionId: string;
  email: string;
  name: string;
  role: AdminRole;
  status: AdminStatus;
  profileImage: string | null;
  emailVerified: boolean;
  otpEnabled: boolean;
  createdAt: Date;
  lastLoginAt: Date | null;
}

export class AdminAuthError extends Error {
  public readonly statusCode: number;
  public readonly reason: string;

  constructor(message: string, statusCode = 401, reason = "unauthorized") {
    super(message);
    this.name = "AdminAuthError";
    this.statusCode = statusCode;
    this.reason = reason;
  }
}

const TRANSIENT_PRISMA_CODES = new Set([
  "P1001",
  "P1002",
  "P1008",
  "P1017",
  "P2024",
]);

function isTransientPrismaConnectionError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const record = err as { code?: unknown; message?: unknown };
  if (
    typeof record.code === "string" &&
    TRANSIENT_PRISMA_CODES.has(record.code)
  ) {
    return true;
  }
  const message = typeof record.message === "string" ? record.message : "";
  return /forcibly closed|connection pool|timed out|server has closed the connection|ECONNRESET|ETIMEDOUT/i.test(
    message
  );
}

async function fetchSessionWithRetry(sessionId: string) {
  const queryArgs = {
    where: { id: sessionId },
    select: {
      id: true,
      adminId: true,
      rememberMe: true,
      lastActiveAt: true,
      expiresAt: true,
      revokedAt: true,
      revokeReason: true,
      admin: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          status: true,
          profileImage: true,
          emailVerified: true,
          otpEnabled: true,
          createdAt: true,
          lastLoginAt: true,
        },
      },
    },
  };

  try {
    return await prisma.adminSession.findUnique(queryArgs);
  } catch (err) {
    if (!isTransientPrismaConnectionError(err)) {
      throw err;
    }
    // Brief pause allows Prisma to discard the closed socket and acquire a healthy connection
    await new Promise((resolve) => setTimeout(resolve, 150));
    return prisma.adminSession.findUnique(queryArgs);
  }
}

/**
 * Write a security or admin activity event directly to ActivityLog.
 */
export async function logSecurityEvent(params: {
  adminEmail: string;
  action: string;
  entityType?: string;
  entityId?: string;
  details?: Record<string, unknown>;
}) {
  try {
    await prisma.activityLog.create({
      data: {
        adminEmail: params.adminEmail.toLowerCase(),
        action: params.action,
        entityType: params.entityType || "AdminSession",
        entityId: params.entityId || null,
        details: (params.details as object | undefined) || undefined,
      },
    });
  } catch (err) {
    console.error("Failed to write security event to ActivityLog:", err);
  }
}

type SessionResolution =
  | { ok: true; admin: AuthenticatedAdmin }
  | { ok: false; reason: string; isTransient?: boolean };

/**
 * Resolve and validate the current authenticated administrator session against PostgreSQL.
 * Memoized per React render pass via React `cache()`.
 */
const resolveAuthenticatedAdmin = cache(async (): Promise<SessionResolution> => {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    const tokenResult = await verifyAdminSessionToken(rawToken);

    if (!tokenResult.valid) {
      if (
        tokenResult.payload?.sid &&
        (tokenResult.reason === "idle_timeout" ||
          tokenResult.reason === "expired")
      ) {
        prisma.adminSession
          .updateMany({
            where: { id: tokenResult.payload.sid, revokedAt: null },
            data: {
              revokedAt: new Date(),
              revokeReason: tokenResult.reason.toUpperCase(),
            },
          })
          .catch(() => null);
      }
      return {
        ok: false,
        reason:
          tokenResult.reason === "idle_timeout"
            ? "idle_timeout"
            : tokenResult.reason === "expired"
              ? "session_expired"
              : "auth_required",
      };
    }

    const session = await fetchSessionWithRetry(tokenResult.payload.sid);

    if (!session || session.adminId !== tokenResult.payload.aid) {
      return { ok: false, reason: "session_expired" };
    }

    if (session.revokedAt) {
      const reason =
        session.revokeReason === "IDLE_TIMEOUT"
          ? "idle_timeout"
          : session.revokeReason === "ACCOUNT_DISABLED"
            ? "account_disabled"
            : "signed_out";
      return { ok: false, reason };
    }

    const now = Date.now();
    if (session.expiresAt.getTime() <= now) {
      await prisma.adminSession.updateMany({
        where: { id: session.id, revokedAt: null },
        data: { revokedAt: new Date(now), revokeReason: "EXPIRED" },
      });
      return { ok: false, reason: "session_expired" };
    }

    // Standard (non-rememberMe) sessions enforce server-side idle timeout
    const idleMs = getAdminIdleMinutes() * 60 * 1000;
    if (!session.rememberMe && now - session.lastActiveAt.getTime() > idleMs) {
      await prisma.adminSession.updateMany({
        where: { id: session.id, revokedAt: null },
        data: { revokedAt: new Date(now), revokeReason: "IDLE_TIMEOUT" },
      });
      await logSecurityEvent({
        adminEmail: session.admin.email,
        action: "ADMIN_IDLE_TIMEOUT",
        entityId: session.id,
      });
      return { ok: false, reason: "idle_timeout" };
    }

    // Disabled or unverified admins must immediately lose access
    if (session.admin.status !== AdminStatus.ACTIVE) {
      await prisma.adminSession.updateMany({
        where: { adminId: session.admin.id, revokedAt: null },
        data: { revokedAt: new Date(now), revokeReason: "ACCOUNT_DISABLED" },
      });
      return { ok: false, reason: "account_disabled" };
    }

    if (!session.admin.emailVerified) {
      return { ok: false, reason: "email_unverified" };
    }

    // Throttled sliding activity refresh (once per minute)
    if (
      now - session.lastActiveAt.getTime() >=
      ADMIN_SESSION_REFRESH_INTERVAL_MS
    ) {
      await prisma.adminSession
        .update({
          where: { id: session.id },
          data: { lastActiveAt: new Date(now) },
        })
        .catch(() => null);

      try {
        const refreshed = await signAdminSessionToken({
          ...tokenResult.payload,
          role: session.admin.role,
          lastActive: now,
        });
        cookieStore.set(
          ADMIN_SESSION_COOKIE,
          refreshed,
          getAdminSessionCookieOptions(session.rememberMe, session.expiresAt)
        );
      } catch {
        // Read-only cookie store in RSC; proxy handles navigation refreshes
      }
    }

    return {
      ok: true,
      admin: {
        id: session.admin.id,
        sessionId: session.id,
        email: session.admin.email,
        name: session.admin.name,
        role: session.admin.role,
        status: session.admin.status,
        profileImage: session.admin.profileImage,
        emailVerified: session.admin.emailVerified,
        otpEnabled: session.admin.otpEnabled,
        createdAt: session.admin.createdAt,
        lastLoginAt: session.admin.lastLoginAt,
      },
    };
  } catch (err) {
    console.error("Error verifying admin session:", err);
    if (isTransientPrismaConnectionError(err)) {
      return {
        ok: false,
        reason: "service_unavailable",
        isTransient: true,
      };
    }
    return { ok: false, reason: "auth_required" };
  }
});

/**
 * Returns the currently authenticated active administrator or null.
 */
export async function getCurrentAdminUser(): Promise<AuthenticatedAdmin | null> {
  const res = await resolveAuthenticatedAdmin();
  return res.ok ? res.admin : null;
}

/**
 * Server-side authorization guard enforcing:
 * 1) Valid, non-revoked, non-expired signed HTTP-only session cookie + DB session
 * 2) ACTIVE status & verified email
 * 3) Required AdminRole (SUPER_ADMIN / ADMIN)
 */
export async function requireAdminAuth(
  requiredRoles: AdminRole[] = [AdminRole.SUPER_ADMIN, AdminRole.ADMIN],
  options: { redirectOnFail?: boolean } = { redirectOnFail: true }
): Promise<AuthenticatedAdmin> {
  const result = await resolveAuthenticatedAdmin();

  if (!result.ok) {
    if (options.redirectOnFail === false) {
      throw new AdminAuthError(
        result.isTransient
          ? "Database connection temporarily unavailable"
          : "Authentication required",
        result.isTransient ? 503 : 401,
        result.reason
      );
    }
    redirect(`/admin/login?reason=${encodeURIComponent(result.reason)}`);
  }

  if (!requiredRoles.includes(result.admin.role)) {
    await logSecurityEvent({
      adminEmail: result.admin.email,
      action: "ADMIN_DENIED_ACCESS",
      entityId: result.admin.id,
      details: { reason: "insufficient_role", role: result.admin.role },
    });
    if (options.redirectOnFail === false) {
      throw new AdminAuthError(
        "Forbidden: insufficient permissions",
        403,
        "insufficient_role"
      );
    }
    redirect("/admin/access-denied");
  }

  return result.admin;
}

/**
 * Record an entry in the administrative activity audit log.
 */
export async function logAdminActivity(
  action: string,
  entityType: string,
  entityId?: string,
  details?: Record<string, unknown>
) {
  try {
    const user = await getCurrentAdminUser();
    if (!user) return;

    await prisma.activityLog.create({
      data: {
        adminEmail: user.email,
        action,
        entityType,
        entityId: entityId || null,
        details: (details as object | undefined) || undefined,
      },
    });
  } catch (err) {
    console.error("Failed to write to activity audit log:", err);
  }
}

import { auth, currentUser } from "@clerk/nextjs/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { isEmailAllowedAdmin } from "@/lib/env";
import {
  ADMIN_GATE_COOKIE,
  ADMIN_TAB_HEARTBEAT_TTL_MS,
  ADMIN_TAB_RELOAD_GRACE_MS,
  getAdminGateCookieOptions,
  signAdminGateToken,
  verifyAdminGateToken,
} from "@/lib/admin-gate-token";
import { Role } from "@prisma/client";

export interface AuthenticatedAdmin {
  id: string;
  clerkId: string;
  email: string;
  name: string | null;
  role: Role;
  avatarUrl: string | null;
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

/**
 * Write a security or admin activity event directly to ActivityLog.
 * Unlike logAdminActivity, this does NOT silently return when the caller is
 * unauthenticated or denied (so denied-access and logout events are always recorded).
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

/**
 * Resolve the primary email of the current Clerk user (if signed in).
 */
export async function getCurrentClerkEmail(): Promise<string | null> {
  try {
    const clerkUser = await currentUser();
    if (!clerkUser) return null;
    const primaryEmail =
      clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId)
        ?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress;
    return primaryEmail?.trim().toLowerCase() || null;
  } catch {
    return null;
  }
}

/**
 * Server-side verification for current admin user identity (Clerk + ADMIN_EMAILS/role).
 * Does NOT check the admin_gate session cookie by itself; use requireAdminAuth() or
 * verifyServerAdminGate() for full resource protection.
 */
export async function getCurrentAdminUser(): Promise<AuthenticatedAdmin | null> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return null;
    }

    const clerkUser = await currentUser();
    if (!clerkUser) {
      return null;
    }

    const primaryEmail =
      clerkUser.emailAddresses.find((e) => e.id === clerkUser.primaryEmailAddressId)
        ?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress;

    if (!primaryEmail) {
      return null;
    }

    // Security Check: Verify email against ADMIN_EMAILS allowlist or Clerk role
    const isAllowed = isEmailAllowedAdmin(primaryEmail);
    const metadataRole = clerkUser.publicMetadata?.role as string | undefined;

    if (!isAllowed && metadataRole !== "admin" && metadataRole !== "editor") {
      return null;
    }

    const determinedRole: Role =
      metadataRole === "editor" ? Role.EDITOR : Role.ADMIN;

    // Sync to local AdminUser table for activity logging and referential integrity
    let adminRecord = null;
    try {
      adminRecord = await prisma.adminUser.upsert({
        where: { clerkId: userId },
        update: {
          email: primaryEmail.toLowerCase(),
          name: `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() || null,
          avatarUrl: clerkUser.imageUrl || null,
          role: determinedRole,
        },
        create: {
          clerkId: userId,
          email: primaryEmail.toLowerCase(),
          name: `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() || null,
          avatarUrl: clerkUser.imageUrl || null,
          role: determinedRole,
        },
      });
    } catch {
      return {
        id: userId,
        clerkId: userId,
        email: primaryEmail,
        name: `${clerkUser.firstName || ""} ${clerkUser.lastName || ""}`.trim() || null,
        role: determinedRole,
        avatarUrl: clerkUser.imageUrl || null,
      };
    }

    return {
      id: adminRecord.id,
      clerkId: adminRecord.clerkId,
      email: adminRecord.email,
      name: adminRecord.name,
      role: adminRecord.role,
      avatarUrl: adminRecord.avatarUrl,
    };
  } catch (err) {
    console.error("Error verifying admin authentication:", err);
    return null;
  }
}

export type ServerGateCheckResult =
  | { ok: true; gateId: string }
  | { ok: false; reason: string };

/**
 * Verifies the signed `admin_gate` session cookie against the PostgreSQL AdminGateSession
 * and active AdminTabSession registry (idle expiry, absolute max lifetime, revocation,
 * and last-tab-closed invalidation).
 */
export async function verifyServerAdminGate(
  userId: string,
  adminEmail: string
): Promise<ServerGateCheckResult> {
  const cookieStore = await cookies();
  const gateCookie = cookieStore.get(ADMIN_GATE_COOKIE)?.value;
  const result = await verifyAdminGateToken(gateCookie, userId);

  if (!result.valid) {
    if (
      result.payload?.gid &&
      (result.reason === "idle_timeout" || result.reason === "max_lifetime")
    ) {
      try {
        const updated = await prisma.adminGateSession.updateMany({
          where: { id: result.payload.gid, revokedAt: null },
          data: {
            revokedAt: new Date(),
            revokeReason: result.reason.toUpperCase(),
          },
        });
        if (updated.count > 0) {
          await logSecurityEvent({
            adminEmail,
            action: "ADMIN_IDLE_TIMEOUT",
            entityId: result.payload.gid,
            details: { reason: result.reason },
          });
        }
      } catch (err) {
        console.error("Failed updating expired gate session:", err);
      }
    }
    try {
      cookieStore.delete(ADMIN_GATE_COOKIE);
    } catch {
      // Read-only cookie store in RSC render; proxy clears on redirect
    }
    return {
      ok: false,
      reason:
        result.reason === "idle_timeout" || result.reason === "max_lifetime"
          ? result.reason
          : "session_required",
    };
  }

  const now = Date.now();
  const gate = await prisma.adminGateSession.findUnique({
    where: { id: result.payload.gid },
    include: {
      tabs: {
        where: { closedAt: null },
      },
    },
  });

  if (!gate || gate.userId !== userId) {
    return { ok: false, reason: "session_required" };
  }

  if (gate.revokedAt) {
    return {
      ok: false,
      reason:
        gate.revokeReason === "IDLE_TIMEOUT"
          ? "idle_timeout"
          : gate.revokeReason === "ALL_TABS_CLOSED"
            ? "tab_closed"
            : "signed_out",
    };
  }

  if (gate.expiresAt.getTime() <= now) {
    await prisma.adminGateSession.update({
      where: { id: gate.id },
      data: { revokedAt: new Date(), revokeReason: "MAX_LIFETIME" },
    });
    await logSecurityEvent({
      adminEmail,
      action: "ADMIN_IDLE_TIMEOUT",
      entityId: gate.id,
      details: { reason: "max_lifetime" },
    });
    return { ok: false, reason: "max_lifetime" };
  }

  // Enforce server-side active tab liveness if tabs were registered on this gate
  if (gate.tabs.length > 0) {
    const expiredClosingTabIds: string[] = [];
    let hasLiveTab = false;

    for (const tab of gate.tabs) {
      const closingExpired =
        tab.closingAt !== null &&
        now - tab.closingAt.getTime() > ADMIN_TAB_RELOAD_GRACE_MS;
      const heartbeatExpired =
        now - tab.lastSeenAt.getTime() > ADMIN_TAB_HEARTBEAT_TTL_MS &&
        now - gate.issuedAt.getTime() > ADMIN_TAB_HEARTBEAT_TTL_MS;

      if (closingExpired) {
        expiredClosingTabIds.push(tab.id);
      } else if (!heartbeatExpired) {
        hasLiveTab = true;
      }
    }

    if (expiredClosingTabIds.length > 0) {
      await prisma.adminTabSession.updateMany({
        where: { id: { in: expiredClosingTabIds } },
        data: { closedAt: new Date() },
      });
    }

    if (!hasLiveTab) {
      await prisma.adminGateSession.update({
        where: { id: gate.id },
        data: { revokedAt: new Date(), revokeReason: "ALL_TABS_CLOSED" },
      });
      await logSecurityEvent({
        adminEmail,
        action: "ADMIN_LOGOUT",
        entityId: gate.id,
        details: { trigger: "all_tabs_closed_or_heartbeat_ttl" },
      });
      try {
        cookieStore.delete(ADMIN_GATE_COOKIE);
      } catch {
        // Read-only in RSC
      }
      return { ok: false, reason: "tab_closed" };
    }
  }

  // Throttled sliding expiry update in DB & cookie (once per minute)
  if (result.needsRefresh) {
    await prisma.adminGateSession.update({
      where: { id: gate.id },
      data: { lastActiveAt: new Date(now) },
    });
    try {
      const refreshedToken = await signAdminGateToken({
        ...result.payload,
        lastActive: now,
      });
      cookieStore.set(ADMIN_GATE_COOKIE, refreshedToken, getAdminGateCookieOptions());
    } catch {
      // Proxy handles cookie refresh on SSR navigation requests
    }
  }

  return { ok: true, gateId: gate.id };
}

/**
 * Resource-based server authorization guard enforcing:
 * 1) Active Clerk session
 * 2) Verified email in ADMIN_EMAILS or allowed role
 * 3) Valid, non-revoked, non-idle `admin_gate` session cookie
 */
export async function requireAdminAuth(
  requiredRoles: Role[] = [Role.ADMIN, Role.EDITOR],
  options: { redirectOnFail?: boolean } = { redirectOnFail: true }
): Promise<AuthenticatedAdmin> {
  const { userId } = await auth();
  if (!userId) {
    if (options.redirectOnFail === false) {
      throw new AdminAuthError("Authentication required", 401, "auth_required");
    }
    redirect("/admin/login?reason=auth_required");
  }

  const user = await getCurrentAdminUser();
  if (!user) {
    const clerkEmail = (await getCurrentClerkEmail()) || `clerk:${userId}`;
    await logSecurityEvent({
      adminEmail: clerkEmail,
      action: "ADMIN_DENIED_ACCESS",
      entityId: userId,
      details: { reason: "not_in_admin_allowlist" },
    });
    if (options.redirectOnFail === false) {
      throw new AdminAuthError("Forbidden: not an allowlisted admin", 403, "denied");
    }
    redirect("/admin/access-denied");
  }

  if (!requiredRoles.includes(user.role)) {
    await logSecurityEvent({
      adminEmail: user.email,
      action: "ADMIN_DENIED_ACCESS",
      entityId: user.id,
      details: { reason: "insufficient_role", role: user.role },
    });
    if (options.redirectOnFail === false) {
      throw new AdminAuthError("Forbidden: insufficient role", 403, "insufficient_role");
    }
    redirect("/admin/access-denied");
  }

  const gateCheck = await verifyServerAdminGate(userId, user.email);
  if (!gateCheck.ok) {
    if (options.redirectOnFail === false) {
      throw new AdminAuthError(
        `Admin gate rejected: ${gateCheck.reason}`,
        401,
        gateCheck.reason
      );
    }
    redirect(`/admin/login?reason=${encodeURIComponent(gateCheck.reason)}`);
  }

  return user;
}

/**
 * Record an entry in the administrative activity audit log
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

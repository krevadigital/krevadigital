import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import {
  getCurrentAdminUser,
  getCurrentClerkEmail,
  logSecurityEvent,
} from "@/lib/auth";
import {
  ADMIN_GATE_COOKIE,
  ADMIN_LOGIN_INTENT_COOKIE,
  ADMIN_NAV_PASS_COOKIE,
  verifyAdminGateToken,
} from "@/lib/admin-gate-token";

export async function POST(req: NextRequest) {
  try {
    const { userId, sessionId } = await auth();
    const body = (await req.json().catch(() => ({}))) as {
      reason?: "manual" | "idle_timeout";
      allDevices?: boolean;
    };

    const reason = body.reason === "idle_timeout" ? "idle_timeout" : "manual";
    const allDevices = Boolean(body.allDevices);

    if (userId) {
      const admin = await getCurrentAdminUser();
      const email =
        admin?.email || (await getCurrentClerkEmail()) || `clerk:${userId}`;

      if (allDevices) {
        await prisma.adminGateSession.updateMany({
          where: { userId, revokedAt: null },
          data: {
            revokedAt: new Date(),
            revokeReason: "ALL_DEVICES_LOGOUT",
          },
        });

        try {
          const client = await clerkClient();
          const sessions = await client.sessions.getSessionList({
            userId,
            status: "active",
          });
          await Promise.all(
            sessions.data.map((session) =>
              client.sessions.revokeSession(session.id, {
                resetDeviceTrust: true,
              })
            )
          );
        } catch (err) {
          console.error("Failed to revoke all Clerk sessions:", err);
        }

        await logSecurityEvent({
          adminEmail: email,
          action: "ADMIN_LOGOUT_ALL_DEVICES",
          entityId: userId,
          details: { trigger: "admin_header_all_devices" },
        });
      } else {
        const gateCookie = req.cookies.get(ADMIN_GATE_COOKIE)?.value;
        const parsed = await verifyAdminGateToken(gateCookie, userId);

        if (parsed.valid) {
          await prisma.adminGateSession.updateMany({
            where: { id: parsed.payload.gid, userId, revokedAt: null },
            data: {
              revokedAt: new Date(),
              revokeReason:
                reason === "idle_timeout" ? "IDLE_TIMEOUT" : "MANUAL_LOGOUT",
            },
          });
          await prisma.adminTabSession.updateMany({
            where: { gateId: parsed.payload.gid, closedAt: null },
            data: { closedAt: new Date() },
          });
        }

        if (sessionId) {
          try {
            const client = await clerkClient();
            await client.sessions.revokeSession(sessionId);
          } catch {
            // Client also invokes clerk.signOut()
          }
        }

        await logSecurityEvent({
          adminEmail: email,
          action: reason === "idle_timeout" ? "ADMIN_IDLE_TIMEOUT" : "ADMIN_LOGOUT",
          entityId: parsed.valid ? parsed.payload.gid : userId,
          details: { reason },
        });
      }
    }
  } catch (err) {
    console.error("Logout endpoint error:", err);
  }

  const res = NextResponse.json(
    { ok: true },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        "Pragma": "no-cache",
        "Expires": "0",
        "Clear-Site-Data": '"cache", "storage"',
      },
    }
  );
  res.cookies.delete({ name: ADMIN_GATE_COOKIE, path: "/" });
  res.cookies.delete({ name: ADMIN_NAV_PASS_COOKIE, path: "/admin" });
  res.cookies.delete({ name: ADMIN_LOGIN_INTENT_COOKIE, path: "/" });
  return res;
}

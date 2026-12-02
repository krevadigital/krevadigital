import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAdminUser, logSecurityEvent } from "@/lib/auth";
import { assertSameOrigin } from "@/lib/admin-security";
import {
  ADMIN_OTP_PENDING_COOKIE,
  ADMIN_SESSION_COOKIE,
  verifyAdminSessionToken,
} from "@/lib/admin-session-token";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as {
      reason?: "manual" | "idle_timeout";
      allDevices?: boolean;
    };

    const reason = body.reason === "idle_timeout" ? "idle_timeout" : "manual";
    const allDevices = Boolean(body.allDevices);

    const rawToken = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    const parsed = await verifyAdminSessionToken(rawToken);
    const currentAdmin = await getCurrentAdminUser();

    if (parsed.valid || parsed.payload) {
      const sid = parsed.valid ? parsed.payload.sid : parsed.payload?.sid;
      const aid = parsed.valid ? parsed.payload.aid : parsed.payload?.aid;

      if (allDevices && aid) {
        await prisma.adminSession.updateMany({
          where: { adminId: aid, revokedAt: null },
          data: {
            revokedAt: new Date(),
            revokeReason: "ALL_DEVICES_LOGOUT",
          },
        });

        if (currentAdmin) {
          await logSecurityEvent({
            adminEmail: currentAdmin.email,
            action: "ADMIN_LOGOUT_ALL_DEVICES",
            entityId: aid,
          });
        }
      } else if (sid) {
        await prisma.adminSession.updateMany({
          where: { id: sid, revokedAt: null },
          data: {
            revokedAt: new Date(),
            revokeReason:
              reason === "idle_timeout" ? "IDLE_TIMEOUT" : "MANUAL_LOGOUT",
          },
        });

        if (currentAdmin) {
          await logSecurityEvent({
            adminEmail: currentAdmin.email,
            action:
              reason === "idle_timeout" ? "ADMIN_IDLE_TIMEOUT" : "ADMIN_LOGOUT",
            entityId: sid,
            details: { reason },
          });
        }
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
        Pragma: "no-cache",
        Expires: "0",
        "Clear-Site-Data": '"cache", "storage"',
      },
    }
  );
  res.cookies.delete({ name: ADMIN_SESSION_COOKIE, path: "/" });
  res.cookies.delete({ name: ADMIN_OTP_PENDING_COOKIE, path: "/" });
  return res;
}

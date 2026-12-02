import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import {
  ADMIN_GATE_COOKIE,
  ADMIN_NAV_PASS_COOKIE,
  verifyAdminGateToken,
} from "@/lib/admin-gate-token";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    const gateCookie = req.cookies.get(ADMIN_GATE_COOKIE)?.value;
    if (userId && gateCookie) {
      const parsed = await verifyAdminGateToken(gateCookie, userId);
      if (parsed.valid) {
        await prisma.adminGateSession.updateMany({
          where: { id: parsed.payload.gid, userId, revokedAt: null },
          data: { revokedAt: new Date(), revokeReason: "LOGIN_RESET" },
        });
      }
    }
  } catch {
    // Best-effort DB cleanup on stale session reset
  }

  const res = NextResponse.json(
    { ok: true },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        "Clear-Site-Data": '"cache"',
      },
    }
  );
  res.cookies.delete({ name: ADMIN_GATE_COOKIE, path: "/" });
  res.cookies.delete({ name: ADMIN_NAV_PASS_COOKIE, path: "/admin" });
  return res;
}

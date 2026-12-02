import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertSameOrigin } from "@/lib/admin-security";
import {
  ADMIN_OTP_PENDING_COOKIE,
  verifyOtpPendingToken,
} from "@/lib/admin-session-token";

export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  try {
    const pendingCookie = req.cookies.get(ADMIN_OTP_PENDING_COOKIE)?.value;
    const payload = await verifyOtpPendingToken(pendingCookie);
    if (payload) {
      await prisma.adminOtp.updateMany({
        where: { id: payload.cid, usedAt: null, revoked: false },
        data: { revoked: true },
      });
    }
  } catch {
    // Best-effort cleanup
  }

  const res = NextResponse.json(
    { ok: true },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
      },
    }
  );
  res.cookies.delete({ name: ADMIN_OTP_PENDING_COOKIE, path: "/" });
  return res;
}

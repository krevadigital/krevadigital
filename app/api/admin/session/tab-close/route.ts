import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import {
  ADMIN_GATE_COOKIE,
  hashTabToken,
  verifyAdminGateToken,
} from "@/lib/admin-gate-token";

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    const gateCookie = req.cookies.get(ADMIN_GATE_COOKIE)?.value;
    const gateParsed = await verifyAdminGateToken(gateCookie, userId);
    if (!gateParsed.valid) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    const rawText = await req.text();
    let tabToken: string | undefined;
    try {
      const parsed = JSON.parse(rawText) as { tabToken?: string };
      tabToken = parsed.tabToken?.trim();
    } catch {
      tabToken = undefined;
    }

    if (!tabToken || tabToken.length < 16) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    const tabHash = await hashTabToken(tabToken);
    const now = new Date();

    await prisma.adminTabSession.updateMany({
      where: {
        gateId: gateParsed.payload.gid,
        tabTokenHash: tabHash,
        closedAt: null,
      },
      data: {
        closingAt: now,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("tab-close beacon error:", err);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}

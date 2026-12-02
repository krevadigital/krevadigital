import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { prisma } from "@/lib/prisma";
import {
  getCurrentAdminUser,
  getCurrentClerkEmail,
  logSecurityEvent,
} from "@/lib/auth";
import { getAdminMaxHours } from "@/lib/env";
import {
  ADMIN_GATE_COOKIE,
  ADMIN_LOGIN_INTENT_COOKIE,
  ADMIN_NAV_PASS_COOKIE,
  getAdminGateCookieOptions,
  getAdminNavPassCookieOptions,
  hashTabToken,
  signAdminGateToken,
  signAdminNavPass,
  verifyLoginIntentToken,
} from "@/lib/admin-gate-token";

export async function POST(req: NextRequest) {
  try {
    const { userId, sessionId, has } = await auth();
    if (!userId) {
      return NextResponse.json(
        { ok: false, status: "unauthenticated" },
        { status: 401 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as { tabToken?: string };
    const tabToken = body.tabToken?.trim();
    if (!tabToken || tabToken.length < 16) {
      return NextResponse.json(
        { ok: false, error: "Invalid tab token" },
        { status: 400 }
      );
    }

    const admin = await getCurrentAdminUser();
    if (!admin) {
      const clerkEmail = (await getCurrentClerkEmail()) || `clerk:${userId}`;
      await logSecurityEvent({
        adminEmail: clerkEmail,
        action: "ADMIN_DENIED_ACCESS",
        entityId: userId,
        details: { reason: "not_in_admin_allowlist_on_login" },
      });
      return NextResponse.json(
        { ok: false, status: "denied" },
        { status: 403 }
      );
    }

    // Require either an active login intent cookie from /admin/login OR a fresh credential verification
    const intentCookie = req.cookies.get(ADMIN_LOGIN_INTENT_COOKIE)?.value;
    const hasIntent = await verifyLoginIntentToken(intentCookie);
    const hasRecentReverify = has({
      reverification: { level: "first_factor", afterMinutes: 3 },
    });

    let hasFreshClerkSession = false;
    if (!hasIntent && !hasRecentReverify && sessionId) {
      try {
        const client = await clerkClient();
        const session = await client.sessions.getSession(sessionId);
        if (session && Date.now() - session.createdAt <= 3 * 60 * 1000) {
          hasFreshClerkSession = true;
        }
      } catch {
        hasFreshClerkSession = false;
      }
    }

    if (!hasIntent && !hasRecentReverify && !hasFreshClerkSession) {
      return NextResponse.json(
        { ok: false, status: "reauth_required" },
        { status: 401 }
      );
    }

    const now = Date.now();
    const maxLifetimeMs = getAdminMaxHours() * 60 * 60 * 1000;
    const gateId = crypto.randomUUID();
    const tabHash = await hashTabToken(tabToken);

    await prisma.adminGateSession.create({
      data: {
        id: gateId,
        userId,
        adminEmail: admin.email,
        clerkSessionId: sessionId || null,
        issuedAt: new Date(now),
        lastActiveAt: new Date(now),
        expiresAt: new Date(now + maxLifetimeMs),
        tabs: {
          create: {
            tabTokenHash: tabHash,
            lastSeenAt: new Date(now),
          },
        },
      },
    });

    const gateToken = await signAdminGateToken({
      gid: gateId,
      uid: userId,
      sid: sessionId || null,
      iat: now,
      lastActive: now,
    });
    const navPassToken = await signAdminNavPass(gateId, userId);

    await logSecurityEvent({
      adminEmail: admin.email,
      action: "ADMIN_LOGIN",
      entityId: gateId,
      details: { clerkSessionId: sessionId || null },
    });

    const res = NextResponse.json(
      { ok: true, status: "established" },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, private",
        },
      }
    );
    res.cookies.set(ADMIN_GATE_COOKIE, gateToken, getAdminGateCookieOptions());
    res.cookies.set(
      ADMIN_NAV_PASS_COOKIE,
      navPassToken,
      getAdminNavPassCookieOptions()
    );
    res.cookies.delete({ name: ADMIN_LOGIN_INTENT_COOKIE, path: "/" });
    return res;
  } catch (err) {
    console.error("Failed to establish admin gate session:", err);
    return NextResponse.json(
      { ok: false, error: "Failed to establish session" },
      { status: 500 }
    );
  }
}

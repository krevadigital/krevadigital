import { NextRequest, NextResponse } from "next/server";
import { auth, reverificationErrorResponse } from "@clerk/nextjs/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AdminAuthError, logSecurityEvent, requireAdminAuth } from "@/lib/auth";
import {
  ADMIN_GATE_COOKIE,
  ADMIN_NAV_PASS_COOKIE,
  ADMIN_TAB_HEARTBEAT_TTL_MS,
  ADMIN_TAB_RELOAD_GRACE_MS,
  getAdminNavPassCookieOptions,
  hashTabToken,
  signAdminNavPass,
  verifyAdminGateToken,
} from "@/lib/admin-gate-token";

function reloginJson(reason: string, status = 401) {
  const res = NextResponse.json(
    { ok: false, action: "relogin", reason },
    {
      status,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
      },
    }
  );
  res.cookies.delete({ name: ADMIN_GATE_COOKIE, path: "/" });
  res.cookies.delete({ name: ADMIN_NAV_PASS_COOKIE, path: "/admin" });
  return res;
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminAuth([Role.ADMIN, Role.EDITOR], {
      redirectOnFail: false,
    });

    const gateCookie = req.cookies.get(ADMIN_GATE_COOKIE)?.value;
    const gateParsed = await verifyAdminGateToken(gateCookie, admin.clerkId);
    if (!gateParsed.valid) {
      return reloginJson(gateParsed.reason);
    }

    const body = (await req.json().catch(() => ({}))) as {
      tabToken?: string;
      mode?: "check" | "reverify";
      navType?: string;
    };

    const tabToken = body.tabToken?.trim();
    const mode = body.mode === "reverify" ? "reverify" : "check";
    const navType = body.navType || "navigate";

    if (!tabToken || tabToken.length < 16) {
      return NextResponse.json(
        { ok: false, action: "reverify", reason: "missing_tab_token" },
        { status: 400 }
      );
    }

    const tabHash = await hashTabToken(tabToken);
    const now = Date.now();
    const gateId = gateParsed.payload.gid;

    if (mode === "check") {
      const tab = await prisma.adminTabSession.findFirst({
        where: {
          gateId,
          tabTokenHash: tabHash,
          closedAt: null,
        },
      });

      if (!tab) {
        return NextResponse.json(
          { ok: false, action: "reverify", reason: "unknown_tab" },
          { status: 403 }
        );
      }

      if (tab.closingAt !== null) {
        const withinReloadGrace =
          navType === "reload" &&
          now - tab.closingAt.getTime() <= ADMIN_TAB_RELOAD_GRACE_MS;

        if (withinReloadGrace) {
          await prisma.adminTabSession.update({
            where: { id: tab.id },
            data: { closingAt: null, lastSeenAt: new Date(now) },
          });
          const navPass = await signAdminNavPass(gateId, admin.clerkId);
          const res = NextResponse.json({ ok: true });
          res.cookies.set(
            ADMIN_NAV_PASS_COOKIE,
            navPass,
            getAdminNavPassCookieOptions()
          );
          return res;
        }

        // Tab was closed and reopened (e.g. Ctrl+Shift+T) or grace window expired
        await prisma.adminTabSession.update({
          where: { id: tab.id },
          data: { closedAt: new Date(now) },
        });

        const otherLiveTabs = await prisma.adminTabSession.count({
          where: {
            gateId,
            id: { not: tab.id },
            closedAt: null,
            lastSeenAt: { gte: new Date(now - ADMIN_TAB_HEARTBEAT_TTL_MS) },
            OR: [
              { closingAt: null },
              { closingAt: { gte: new Date(now - ADMIN_TAB_RELOAD_GRACE_MS) } },
            ],
          },
        });

        if (otherLiveTabs === 0) {
          await prisma.adminGateSession.updateMany({
            where: { id: gateId, revokedAt: null },
            data: { revokedAt: new Date(now), revokeReason: "ALL_TABS_CLOSED" },
          });
          await logSecurityEvent({
            adminEmail: admin.email,
            action: "ADMIN_LOGOUT",
            entityId: gateId,
            details: { trigger: "closed_tab_reopened", navType },
          });
          return reloginJson("tab_closed", 401);
        }

        return NextResponse.json(
          { ok: false, action: "reverify", reason: "tab_was_closed" },
          { status: 403 }
        );
      }

      await prisma.adminTabSession.update({
        where: { id: tab.id },
        data: { lastSeenAt: new Date(now) },
      });

      const navPass = await signAdminNavPass(gateId, admin.clerkId);
      const res = NextResponse.json({ ok: true });
      res.cookies.set(
        ADMIN_NAV_PASS_COOKIE,
        navPass,
        getAdminNavPassCookieOptions()
      );
      return res;
    }

    // mode === "reverify": Require Clerk credential reverification before admitting a new tab
    const { has } = await auth();
    if (!has({ reverification: { level: "first_factor", afterMinutes: 1 } })) {
      return reverificationErrorResponse({
        level: "first_factor",
        afterMinutes: 1,
      });
    }

    await prisma.adminTabSession.upsert({
      where: { tabTokenHash: tabHash },
      update: {
        gateId,
        lastSeenAt: new Date(now),
        closingAt: null,
        closedAt: null,
      },
      create: {
        gateId,
        tabTokenHash: tabHash,
        lastSeenAt: new Date(now),
      },
    });

    await logSecurityEvent({
      adminEmail: admin.email,
      action: "ADMIN_TAB_VERIFIED",
      entityId: gateId,
    });

    const navPass = await signAdminNavPass(gateId, admin.clerkId);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(
      ADMIN_NAV_PASS_COOKIE,
      navPass,
      getAdminNavPassCookieOptions()
    );
    return res;
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return reloginJson(error.reason, error.statusCode);
    }
    console.error("Tab handshake error:", error);
    return NextResponse.json(
      { ok: false, error: "Handshake failed" },
      { status: 500 }
    );
  }
}

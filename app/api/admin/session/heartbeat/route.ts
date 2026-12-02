import { NextRequest, NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AdminAuthError, requireAdminAuth } from "@/lib/auth";
import { getAdminIdleMinutes } from "@/lib/env";
import {
  ADMIN_GATE_COOKIE,
  hashTabToken,
  verifyAdminGateToken,
} from "@/lib/admin-gate-token";

// In-memory burst limiter per IP+gate (supplemented by DB per-tab interval check)
const heartbeatRateMap = new Map<string, number[]>();
const BURST_WINDOW_MS = 60 * 1000;
const BURST_MAX_REQUESTS = 15;
const MIN_TAB_INTERVAL_MS = 5 * 1000;

function checkBurstRateLimit(key: string, now: number): boolean {
  const existing = heartbeatRateMap.get(key) || [];
  const recent = existing.filter((ts) => now - ts < BURST_WINDOW_MS);
  if (recent.length >= BURST_MAX_REQUESTS) {
    heartbeatRateMap.set(key, recent);
    return false;
  }
  recent.push(now);
  heartbeatRateMap.set(key, recent);
  if (heartbeatRateMap.size > 1000) {
    // Evict oldest keys cleanly to keep memory bounded
    const firstKey = heartbeatRateMap.keys().next().value;
    if (firstKey) heartbeatRateMap.delete(firstKey);
  }
  return true;
}

export async function POST(req: NextRequest) {
  try {
    const admin = await requireAdminAuth([Role.ADMIN, Role.EDITOR], {
      redirectOnFail: false,
    });

    const gateCookie = req.cookies.get(ADMIN_GATE_COOKIE)?.value;
    const gateParsed = await verifyAdminGateToken(gateCookie, admin.clerkId);
    if (!gateParsed.valid) {
      return NextResponse.json(
        { ok: false, reason: gateParsed.reason },
        { status: 401 }
      );
    }

    const now = Date.now();
    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    if (!checkBurstRateLimit(`${clientIp}:${gateParsed.payload.gid}`, now)) {
      return NextResponse.json(
        { ok: false, error: "Too many heartbeat requests" },
        { status: 429, headers: { "Retry-After": "30" } }
      );
    }

    const body = (await req.json().catch(() => ({}))) as { tabToken?: string };
    const tabToken = body.tabToken?.trim();
    if (!tabToken || tabToken.length < 16) {
      return NextResponse.json(
        { ok: false, error: "Missing tab token" },
        { status: 400 }
      );
    }

    const tabHash = await hashTabToken(tabToken);
    const tab = await prisma.adminTabSession.findFirst({
      where: {
        gateId: gateParsed.payload.gid,
        tabTokenHash: tabHash,
        closedAt: null,
      },
    });

    if (!tab) {
      return NextResponse.json(
        { ok: false, reason: "tab_closed" },
        { status: 401 }
      );
    }

    if (now - tab.lastSeenAt.getTime() < MIN_TAB_INTERVAL_MS) {
      return NextResponse.json(
        { ok: false, error: "Heartbeat rate limit exceeded" },
        { status: 429, headers: { "Retry-After": "25" } }
      );
    }

    await prisma.adminTabSession.update({
      where: { id: tab.id },
      data: { lastSeenAt: new Date(now), closingAt: null },
    });

    return NextResponse.json(
      {
        ok: true,
        idleMinutes: getAdminIdleMinutes(),
        serverTime: now,
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, private",
        },
      }
    );
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json(
        { ok: false, reason: error.reason },
        { status: error.statusCode }
      );
    }
    console.error("Heartbeat error:", error);
    return NextResponse.json(
      { ok: false, error: "Heartbeat failed" },
      { status: 500 }
    );
  }
}

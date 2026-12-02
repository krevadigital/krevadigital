import { NextResponse } from "next/server";
import { AdminRole } from "@prisma/client";
import { AdminAuthError, requireAdminAuth } from "@/lib/auth";
import { getAdminIdleMinutes } from "@/lib/env";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
};

export async function POST() {
  try {
    const admin = await requireAdminAuth(
      [AdminRole.SUPER_ADMIN, AdminRole.ADMIN],
      { redirectOnFail: false }
    );

    return NextResponse.json(
      {
        ok: true,
        adminId: admin.id,
        role: admin.role,
        idleMinutes: getAdminIdleMinutes(),
        serverTime: Date.now(),
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json(
        { ok: false, reason: error.reason },
        { status: error.statusCode, headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { ok: false, error: "Session verification failed" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

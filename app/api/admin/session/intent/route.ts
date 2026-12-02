import { NextResponse } from "next/server";
import {
  ADMIN_GATE_COOKIE,
  ADMIN_LOGIN_INTENT_COOKIE,
  ADMIN_NAV_PASS_COOKIE,
  getLoginIntentCookieOptions,
  signLoginIntentToken,
} from "@/lib/admin-gate-token";

export async function POST() {
  const intentToken = await signLoginIntentToken();
  const res = NextResponse.json(
    { ok: true },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
      },
    }
  );
  res.cookies.set(
    ADMIN_LOGIN_INTENT_COOKIE,
    intentToken,
    getLoginIntentCookieOptions()
  );
  res.cookies.delete({ name: ADMIN_GATE_COOKIE, path: "/" });
  res.cookies.delete({ name: ADMIN_NAV_PASS_COOKIE, path: "/admin" });
  return res;
}

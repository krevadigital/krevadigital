import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_OTP_PENDING_COOKIE,
  ADMIN_SESSION_COOKIE,
  getAdminSessionCookieOptions,
  signAdminSessionToken,
  verifyAdminSessionToken,
  verifyOtpPendingToken,
} from "@/lib/admin-session-token";

const PUBLIC_ADMIN_AUTH_PATHS = new Set([
  "/admin/login",
  "/admin/forgot-password",
  "/admin/reset-password",
  "/admin/setup-password",
  "/admin/access-denied",
]);

function applyAdminSecurityHeaders(
  res: NextResponse,
  clearCache = false
): NextResponse {
  res.headers.set(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private"
  );
  res.headers.set("Pragma", "no-cache");
  res.headers.set("Expires", "0");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");

  if (clearCache) {
    res.headers.set("Clear-Site-Data", '"cache"');
  }

  return res;
}

function redirectToAdminLogin(
  reqUrl: string,
  reason: string
): NextResponse {
  const loginUrl = new URL("/admin/login", reqUrl);
  if (reason) {
    loginUrl.searchParams.set("reason", reason);
  }

  const res = NextResponse.redirect(loginUrl);
  res.cookies.delete({ name: ADMIN_SESSION_COOKIE, path: "/" });
  return applyAdminSecurityHeaders(res, true);
}

/**
 * Next.js 16 Proxy Convention
 *
 * Handles:
 * - Optimistic cookie verification for /admin routes
 * - Pending-OTP gate on /admin/verify-otp
 * - Optimistic SUPER_ADMIN role gate on /admin/admins
 * - Sliding session refresh
 * - Admin security & no-cache headers
 */
export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 1. Apply security headers to admin APIs and upload endpoint
  if (
    pathname.startsWith("/api/admin") ||
    pathname === "/api/upload"
  ) {
    return applyAdminSecurityHeaders(NextResponse.next(), false);
  }

  // 2. Enforce route protection on /admin and /admin/*
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    // Allow public auth routes
    if (PUBLIC_ADMIN_AUTH_PATHS.has(pathname)) {
      return applyAdminSecurityHeaders(NextResponse.next(), false);
    }

    // /admin/verify-otp is ONLY accessible during an active pending OTP challenge
    if (pathname === "/admin/verify-otp") {
      const pendingCookie = req.cookies.get(ADMIN_OTP_PENDING_COOKIE)?.value;
      const pendingPayload = await verifyOtpPendingToken(pendingCookie);
      if (!pendingPayload) {
        const loginUrl = new URL("/admin/login", req.url);
        loginUrl.searchParams.set("reason", "otp_required");
        const res = NextResponse.redirect(loginUrl);
        res.cookies.delete({ name: ADMIN_OTP_PENDING_COOKIE, path: "/" });
        return applyAdminSecurityHeaders(res, false);
      }
      return applyAdminSecurityHeaders(NextResponse.next(), false);
    }

    // All other /admin/* routes require a valid signed session cookie
    const sessionCookie = req.cookies.get(ADMIN_SESSION_COOKIE)?.value;
    const sessionResult = await verifyAdminSessionToken(sessionCookie);

    if (!sessionResult.valid) {
      const reason =
        sessionResult.reason === "idle_timeout" ||
        sessionResult.reason === "expired"
          ? sessionResult.reason === "expired"
            ? "session_expired"
            : "idle_timeout"
          : "auth_required";

      return redirectToAdminLogin(req.url, reason);
    }

    // Optimistic SUPER_ADMIN gate for /admin/admins (server page & actions also verify DB role)
    if (
      (pathname === "/admin/admins" || pathname.startsWith("/admin/admins/")) &&
      sessionResult.payload.role !== "SUPER_ADMIN"
    ) {
      return applyAdminSecurityHeaders(
        NextResponse.redirect(new URL("/admin/access-denied", req.url)),
        false
      );
    }

    const res = NextResponse.next();
    applyAdminSecurityHeaders(res, false);

    // Refresh sliding activity timestamp in cookie
    if (sessionResult.needsRefresh) {
      const refreshedToken = await signAdminSessionToken({
        ...sessionResult.payload,
        lastActive: Date.now(),
      });
      res.cookies.set(
        ADMIN_SESSION_COOKIE,
        refreshedToken,
        getAdminSessionCookieOptions(
          sessionResult.payload.rememberMe,
          new Date(sessionResult.payload.exp)
        )
      );
    }

    return res;
  }

  return NextResponse.next();
}

export default proxy;

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};


import { NextResponse } from "next/server";
import { clerkMiddleware } from "@clerk/nextjs/server";
import {
  ADMIN_GATE_COOKIE,
  ADMIN_NAV_PASS_COOKIE,
  getAdminGateCookieOptions,
  signAdminGateToken,
  verifyAdminGateToken,
  verifyAdminNavPass,
} from "@/lib/admin-gate-token";

const ADMIN_PUBLIC_PORTAL_PATHS = new Set([
  "/admin/login",
  "/admin/login/complete",
  "/admin/verify",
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
  loginUrl.searchParams.set("reason", reason);

  const res = NextResponse.redirect(loginUrl);

  res.cookies.delete({ name: ADMIN_GATE_COOKIE, path: "/" });
  res.cookies.delete({ name: ADMIN_NAV_PASS_COOKIE, path: "/admin" });

  return applyAdminSecurityHeaders(res, true);
}

/**
 * Next.js 16 Proxy Convention
 *
 * Handles:
 * - Clerk authentication
 * - Clerk Frontend API Proxy
 * - Admin session cookie validation
 * - Sliding session expiry
 * - Per-tab verification redirects
 * - Admin security headers
 */

const proxyHandler = clerkMiddleware(
  async (auth, req) => {
    const { pathname, search } = req.nextUrl;

    // 1. Apply no-store & noindex headers to admin APIs
    if (
      pathname.startsWith("/api/admin") ||
      pathname === "/api/upload"
    ) {
      const res = NextResponse.next();
      return applyAdminSecurityHeaders(res, false);
    }

    // 2. Enforce strict gate on /admin routes
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {

      // Allow public admin portal routes
      if (ADMIN_PUBLIC_PORTAL_PATHS.has(pathname)) {
        return applyAdminSecurityHeaders(
          NextResponse.next(),
          false
        );
      }

      // Require active Clerk session
      const { userId } = await auth();

      if (!userId) {
        return redirectToAdminLogin(req.url, "auth_required");
      }

      // Validate signed admin gate session cookie
      const gateCookie = req.cookies.get(ADMIN_GATE_COOKIE)?.value;

      const gateResult = await verifyAdminGateToken(
        gateCookie,
        userId
      );

      if (!gateResult.valid) {
        const reason =
          gateResult.reason === "idle_timeout" ||
            gateResult.reason === "max_lifetime"
            ? gateResult.reason
            : "session_required";

        return redirectToAdminLogin(req.url, reason);
      }

      // Detect Next.js client transitions and document navigation
      const isNextAction = req.headers.has("next-action");

      const isRsc =
        req.headers.get("rsc") === "1" ||
        req.headers.has("next-router-state-tree");

      const isPrefetch =
        req.headers.has("next-router-prefetch") ||
        req.headers.get("purpose") === "prefetch" ||
        (req.headers.get("sec-purpose") || "").includes("prefetch");

      const isDocumentGet =
        req.method === "GET" &&
        !isRsc &&
        !isPrefetch &&
        !isNextAction;

      // Require one-time navigation verification
      if (isDocumentGet) {
        const navPass = req.cookies.get(
          ADMIN_NAV_PASS_COOKIE
        )?.value;

        const passValid = await verifyAdminNavPass(
          navPass,
          gateResult.payload.gid,
          userId
        );

        if (!passValid) {
          const verifyUrl = new URL(
            "/admin/verify",
            req.url
          );

          verifyUrl.searchParams.set(
            "next",
            `${pathname}${search}`
          );

          const redirectRes = NextResponse.redirect(verifyUrl);

          return applyAdminSecurityHeaders(
            redirectRes,
            false
          );
        }
      }

      const res = NextResponse.next();

      applyAdminSecurityHeaders(res, false);

      // Consume one-time document pass
      if (isDocumentGet) {
        res.cookies.delete({
          name: ADMIN_NAV_PASS_COOKIE,
          path: "/admin",
        });
      }

      // Refresh sliding idle expiry
      if (gateResult.needsRefresh) {
        const refreshedToken = await signAdminGateToken({
          ...gateResult.payload,
          lastActive: Date.now(),
        });

        res.cookies.set(
          ADMIN_GATE_COOKIE,
          refreshedToken,
          getAdminGateCookieOptions()
        );
      }

      return res;
    }

    return NextResponse.next();
  },
  {
    // Enable Clerk Frontend API Proxy
    frontendApiProxy: {
      enabled: true,
    },
  }
);

export default proxyHandler;

export const proxy = proxyHandler;

export const config = {
  matcher: [
    // Clerk Frontend API Proxy
    "/__clerk/(.*)",

    // Skip Next.js internals and static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",

    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};

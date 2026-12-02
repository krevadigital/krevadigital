import { NextResponse } from "next/server";
import { clerkMiddleware, clerkFrontendApiProxy } from "@clerk/nextjs/server";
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

function applyAdminSecurityHeaders(res: NextResponse, clearCache = false): NextResponse {
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.headers.set("Pragma", "no-cache");
  res.headers.set("Expires", "0");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (clearCache) {
    res.headers.set("Clear-Site-Data", '"cache"');
  }
  return res;
}

function redirectToAdminLogin(reqUrl: string, reason: string): NextResponse {
  const loginUrl = new URL("/admin/login", reqUrl);
  loginUrl.searchParams.set("reason", reason);
  const res = NextResponse.redirect(loginUrl);
  res.cookies.delete({ name: ADMIN_GATE_COOKIE, path: "/" });
  res.cookies.delete({ name: ADMIN_NAV_PASS_COOKIE, path: "/admin" });
  return applyAdminSecurityHeaders(res, true);
}

/**
 * Next.js 16 Proxy Convention
 * Handles request-level routing, Clerk Frontend API proxying (/ __clerk/*),
 * admin_gate session cookie validation, sliding expiry, per-tab verification redirects,
 * and anti-caching headers on all admin routes.
 */
const proxyHandler = clerkMiddleware(
  async (auth, req) => {
    const { pathname, search } = req.nextUrl;

    // 1. Forward /__clerk/* requests to Clerk's Frontend API proxy
    if (pathname.startsWith("/__clerk")) {
      return clerkFrontendApiProxy(req);
    }

    // 2. Apply no-store & noindex headers to admin APIs
    if (pathname.startsWith("/api/admin") || pathname === "/api/upload") {
      const res = NextResponse.next();
      return applyAdminSecurityHeaders(res, false);
    }

    // 3. Enforce strict gate on /admin routes
    if (pathname === "/admin" || pathname.startsWith("/admin/")) {
      // Allow portal routes (login, login/complete, verify, access-denied)
      if (ADMIN_PUBLIC_PORTAL_PATHS.has(pathname)) {
        return applyAdminSecurityHeaders(NextResponse.next(), false);
      }

      // Require active Clerk session
      const { userId } = await auth();
      if (!userId) {
        return redirectToAdminLogin(req.url, "auth_required");
      }

      // Require signed, valid admin_gate SESSION cookie matching userId + idle/max bounds
      const gateCookie = req.cookies.get(ADMIN_GATE_COOKIE)?.value;
      const gateResult = await verifyAdminGateToken(gateCookie, userId);

      if (!gateResult.valid) {
        const reason =
          gateResult.reason === "idle_timeout" || gateResult.reason === "max_lifetime"
            ? gateResult.reason
            : "session_required";
        return redirectToAdminLogin(req.url, reason);
      }

      // Distinguish initial browser document navigation (new tab, bookmark, Ctrl+Shift+T, F5)
      // from Next.js App Router client transitions (RSC) and Server Action POSTs.
      const isNextAction = req.headers.has("next-action");
      const isRsc =
        req.headers.get("rsc") === "1" || req.headers.has("next-router-state-tree");
      const isPrefetch =
        req.headers.has("next-router-prefetch") ||
        req.headers.get("purpose") === "prefetch" ||
        (req.headers.get("sec-purpose") || "").includes("prefetch");
      const isDocumentGet =
        req.method === "GET" && !isRsc && !isPrefetch && !isNextAction;

      if (isDocumentGet) {
        const navPass = req.cookies.get(ADMIN_NAV_PASS_COOKIE)?.value;
        const passValid = await verifyAdminNavPass(
          navPass,
          gateResult.payload.gid,
          userId
        );

        if (!passValid) {
          const verifyUrl = new URL("/admin/verify", req.url);
          verifyUrl.searchParams.set("next", `${pathname}${search}`);
          const redirectRes = NextResponse.redirect(verifyUrl);
          return applyAdminSecurityHeaders(redirectRes, false);
        }
      }

      const res = NextResponse.next();
      applyAdminSecurityHeaders(res, false);

      // Consume one-time document pass so opening a second tab cannot piggyback on it
      if (isDocumentGet) {
        res.cookies.delete({ name: ADMIN_NAV_PASS_COOKIE, path: "/admin" });
      }

      // Sliding idle refresh (throttled to at most once per minute)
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
    frontendApiProxy: {
      enabled: Boolean(process.env.NEXT_PUBLIC_CLERK_PROXY_URL),
    },
  }
);

export default proxyHandler;
export const proxy = proxyHandler;

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
    // Always run for Clerk-specific Frontend API proxy routes
    "/__clerk/(.*)",
  ],
};

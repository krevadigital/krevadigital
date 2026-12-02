"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useClerk, useReverification } from "@clerk/nextjs";
import { isReverificationCancelledError } from "@clerk/nextjs/errors";
import { ShieldCheck, Lock, LogOut, ArrowRight, AlertCircle } from "lucide-react";
import { KrevaLogo } from "@/components/brand/kreva-logo";
import { Button } from "@/components/ui/button";
import { SITE_CONFIG } from "@/lib/site-config";
import {
  ADMIN_BROADCAST_CHANNEL,
  ADMIN_TAB_TOKEN_STORAGE_KEY,
  type AdminBroadcastMessage,
} from "@/lib/admin-session-constants";

interface AdminVerifyClientProps {
  adminEmail: string;
  nextUrl?: string;
}

interface HandshakeResponse {
  ok?: boolean;
  action?: "relogin" | "reverify";
  reason?: string;
  clerk_error?: unknown;
}

function sanitizeNextAdminUrl(raw: string | undefined): string {
  if (!raw || !raw.startsWith("/admin") || raw.startsWith("//")) {
    return "/admin";
  }
  if (
    raw.startsWith("/admin/login") ||
    raw.startsWith("/admin/verify") ||
    raw.startsWith("/admin/access-denied")
  ) {
    return "/admin";
  }
  return raw;
}

function createTabToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${crypto.randomUUID()}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export function AdminVerifyClient({
  adminEmail,
  nextUrl,
}: AdminVerifyClientProps) {
  const { signOut } = useClerk();
  const safeNext = useMemo(() => sanitizeNextAdminUrl(nextUrl), [nextUrl]);
  const [stage, setStage] = useState<"checking" | "confirm">("checking");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const reverifyFetcher = useReverification(async (candidateToken: string) => {
    const res = await fetch("/api/admin/session/tab-handshake", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({
        mode: "reverify",
        tabToken: candidateToken,
      }),
    });
    return res;
  });

  useEffect(() => {
    let cancelled = false;

    async function verifyExistingTab() {
      let existingToken: string | null = null;
      try {
        existingToken = sessionStorage.getItem(ADMIN_TAB_TOKEN_STORAGE_KEY);
      } catch {
        existingToken = null;
      }

      if (!existingToken) {
        if (!cancelled) setStage("confirm");
        return;
      }

      const navEntry = performance.getEntriesByType("navigation")[0] as
        | PerformanceNavigationTiming
        | undefined;
      const navType = navEntry?.type || "navigate";

      try {
        const res = await fetch("/api/admin/session/tab-handshake", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            mode: "check",
            tabToken: existingToken,
            navType,
          }),
        });

        const data = (await res.json().catch(() => ({}))) as HandshakeResponse;
        if (cancelled) return;

        if (res.ok && data.ok) {
          window.location.replace(safeNext);
          return;
        }

        if (data.action === "relogin" || res.status === 401) {
          try {
            sessionStorage.removeItem(ADMIN_TAB_TOKEN_STORAGE_KEY);
          } catch {
            // ignore
          }
          await signOut().catch(() => null);
          window.location.replace(
            `/admin/login?reason=${encodeURIComponent(data.reason || "tab_closed")}`
          );
          return;
        }

        try {
          sessionStorage.removeItem(ADMIN_TAB_TOKEN_STORAGE_KEY);
        } catch {
          // ignore
        }
        setStage("confirm");
      } catch {
        if (!cancelled) setStage("confirm");
      }
    }

    verifyExistingTab();

    return () => {
      cancelled = true;
    };
  }, [safeNext, signOut]);

  const handleConfirmIdentity = async () => {
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const candidateToken = createTabToken();
      const responseData = (await reverifyFetcher(candidateToken)) as unknown as
        | Response
        | HandshakeResponse;

      let parsed: HandshakeResponse;
      if (responseData instanceof Response) {
        parsed = (await responseData.json().catch(() => ({}))) as HandshakeResponse;
      } else {
        parsed = responseData || {};
      }

      if (parsed.ok) {
        sessionStorage.setItem(ADMIN_TAB_TOKEN_STORAGE_KEY, candidateToken);
        window.location.replace(safeNext);
        return;
      }

      if (parsed.action === "relogin") {
        await signOut().catch(() => null);
        window.location.replace(
          `/admin/login?reason=${encodeURIComponent(parsed.reason || "session_required")}`
        );
        return;
      }

      setErrorMsg("Identity verification could not be completed. Please sign in again.");
    } catch (err) {
      if (isReverificationCancelledError(err)) {
        setErrorMsg("Verification was cancelled. Confirm your identity to continue.");
      } else {
        setErrorMsg("Verification failed. Try again or sign in with your password.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignInAgain = async () => {
    setSubmitting(true);
    try {
      sessionStorage.removeItem(ADMIN_TAB_TOKEN_STORAGE_KEY);
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel(ADMIN_BROADCAST_CHANNEL);
        const msg: AdminBroadcastMessage = {
          type: "SIGNED_OUT",
          reason: "manual",
        };
        channel.postMessage(msg);
        channel.close();
      }
    } catch {
      // ignore
    }

    await fetch("/api/admin/session/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ reason: "manual" }),
    }).catch(() => null);

    await signOut().catch(() => null);
    window.location.replace("/admin/login?reason=auth_required");
  };

  if (stage === "checking") {
    return (
      <div className="min-h-dvh bg-[var(--surface-subtle)] flex items-center justify-center p-4 kreva-surface-grid">
        <div className="w-full max-w-sm bg-white border border-[var(--border)] rounded-2xl p-8 text-center shadow-sm">
          <div className="flex justify-center mb-6">
            <KrevaLogo variant="full" surface="light" size="navbar" href="/" />
          </div>
          <div className="w-8 h-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm font-semibold text-[var(--navy)]">
            Verifying admin tab session...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-[var(--surface-subtle)] flex flex-col justify-between p-4 sm:p-8 lg:p-12 kreva-surface-grid">
      <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
        <KrevaLogo variant="full" surface="light" size="sm" href="/" />
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--subtle)]">
          <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
          <span>Per-Tab Verification</span>
        </div>
      </div>

      <main className="my-auto py-8 flex items-center justify-center">
        <div className="w-full max-w-md bg-white border border-[var(--border)] rounded-2xl p-6 sm:p-8 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--accent)] mb-5">
            <Lock className="w-6 h-6" />
          </div>

          <h1 className="admin-h1 text-[var(--navy)] mb-2">
            Confirm it&apos;s you
          </h1>
          <p className="text-sm text-[var(--muted)] leading-relaxed mb-5">
            This admin page was opened in a new browser tab or unverified window.
            Confirm your identity as{" "}
            <span className="font-semibold text-[var(--navy)] break-all">
              {adminEmail}
            </span>{" "}
            before any {SITE_CONFIG.name} dashboard data is loaded.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-700"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="space-y-3">
            <Button
              type="button"
              variant="primary"
              onClick={handleConfirmIdentity}
              disabled={submitting}
              className="w-full min-h-[48px] justify-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)]"
            >
              <span>
                {submitting ? "Verifying..." : "Confirm it's you & Continue"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleSignInAgain}
              disabled={submitting}
              className="w-full min-h-[44px] justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign in with password instead</span>
            </Button>
          </div>
        </div>
      </main>

      <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--subtle)]">
        <span>
          &copy; {new Date().getFullYear()} {SITE_CONFIG.name}
        </span>
        <span>Tab Handshake Gate</span>
      </div>
    </div>
  );
}

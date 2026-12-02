"use client";

import React, { useEffect, useState } from "react";
import { SignIn, useAuth, useClerk } from "@clerk/nextjs";
import { AlertTriangle, Clock, ShieldCheck } from "lucide-react";
import { ADMIN_TAB_TOKEN_STORAGE_KEY } from "@/lib/admin-session-constants";

interface AdminLoginClientProps {
  hadStaleClerkSession: boolean;
  reason?: string;
}

const REASON_MESSAGES: Record<string, string> = {
  idle_timeout:
    "Your admin session timed out due to inactivity. Please sign in again.",
  max_lifetime:
    "Your maximum admin session window expired. Please sign in again.",
  tab_closed:
    "Your previous admin session ended when the admin tab was closed. Please sign in again.",
  signed_out: "You have been signed out of the admin portal.",
  session_expired:
    "Your admin session expired or was revoked. Please sign in again.",
  session_required:
    "Admin gate verification is required before entering the dashboard.",
  auth_required: "Please sign in with an authorized administrator account.",
};

export function AdminLoginClient({
  hadStaleClerkSession,
  reason,
}: AdminLoginClientProps) {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const [ready, setReady] = useState(!hadStaleClerkSession);
  const [intentArmed, setIntentArmed] = useState(false);

  // Clear per-tab token on login screen mount and clear any stale Clerk session
  useEffect(() => {
    try {
      sessionStorage.removeItem(ADMIN_TAB_TOKEN_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }

    if (!isLoaded) return;

    let cancelled = false;

    async function prepareLogin() {
      if (hadStaleClerkSession || isSignedIn) {
        await fetch("/api/admin/session/clear", {
          method: "POST",
          credentials: "same-origin",
        }).catch(() => null);
        if (isSignedIn) {
          await signOut({ redirectUrl: undefined }).catch(() => null);
        }
      }

      if (cancelled) return;

      await fetch("/api/admin/session/intent", {
        method: "POST",
        credentials: "same-origin",
      }).catch(() => null);

      if (!cancelled) {
        setIntentArmed(true);
        setReady(true);
      }
    }

    prepareLogin();

    return () => {
      cancelled = true;
    };
  }, [hadStaleClerkSession, isLoaded, isSignedIn, signOut]);

  const reasonBanner = reason ? REASON_MESSAGES[reason] : undefined;

  return (
    <div className="space-y-4">
      {reasonBanner && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/90 px-4 py-3 text-xs sm:text-sm text-[var(--navy)]"
        >
          {reason === "idle_timeout" || reason === "max_lifetime" ? (
            <Clock className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
          ) : reason === "tab_closed" ? (
            <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
          )}
          <span>{reasonBanner}</span>
        </div>
      )}

      {!ready || !intentArmed ? (
        <div className="bg-white border border-[var(--border)] rounded-xl p-8 text-center shadow-sm">
          <div className="w-8 h-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm font-medium text-[var(--navy)]">
            Preparing secure admin sign-in...
          </p>
        </div>
      ) : (
        <div className="flex justify-center">
          <SignIn
            routing="hash"
            forceRedirectUrl="/admin/login/complete"
            fallbackRedirectUrl="/admin/login/complete"
            appearance={{
              variables: {
                colorPrimary: "#0E4FCA",
                colorBackground: "#FFFFFF",
                borderRadius: "0.75rem",
                fontFamily: "var(--font-sans)",
              },
              elements: {
                rootBox: "w-full shadow-none",
                card: "bg-white border border-[var(--border)] rounded-xl shadow-sm p-6 sm:p-8 w-full",
                headerTitle: "text-xl font-bold text-[#0B1B4D]",
                headerSubtitle: "text-xs text-[#475569]",
                formButtonPrimary:
                  "bg-[#0E4FCA] hover:bg-[#0B3FA3] text-white rounded-lg text-sm font-semibold py-3 transition-colors shadow-none",
                formFieldInput:
                  "rounded-lg border-[var(--border)] bg-white text-base sm:text-sm focus:border-[#0E4FCA] focus:ring-1 focus:ring-[#0E4FCA] shadow-none",
                formFieldLabel: "text-xs font-semibold text-[#0B1B4D]",
                dividerLine: "bg-[var(--border)]",
                dividerText: "text-xs text-[#64748B]",
                socialButtonsBlockButton:
                  "rounded-lg border-[var(--border)] hover:bg-[#EEF4FF] text-sm text-[#0B1B4D]",
                footerAction: "hidden",
                footer: "hidden",
              },
            }}
          />
        </div>
      )}
    </div>
  );
}

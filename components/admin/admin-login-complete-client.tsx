"use client";

import React, { useEffect, useState } from "react";
import { useAuth, useClerk } from "@clerk/nextjs";
import { KrevaLogo } from "@/components/brand/kreva-logo";
import {
  ADMIN_BROADCAST_CHANNEL,
  ADMIN_TAB_TOKEN_STORAGE_KEY,
  type AdminBroadcastMessage,
} from "@/lib/admin-session-constants";

export function AdminLoginCompleteClient() {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const [statusMessage, setStatusMessage] = useState(
    "Securing your administrator session..."
  );

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      window.location.replace("/admin/login?reason=auth_required");
      return;
    }

    let cancelled = false;

    async function establishGate() {
      try {
        const tabToken =
          typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
            ? `${crypto.randomUUID()}-${crypto.randomUUID().slice(0, 8)}`
            : `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

        sessionStorage.setItem(ADMIN_TAB_TOKEN_STORAGE_KEY, tabToken);

        const res = await fetch("/api/admin/session/establish", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ tabToken }),
        });

        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          status?: string;
        };

        if (cancelled) return;

        if (res.status === 403 || data.status === "denied") {
          sessionStorage.removeItem(ADMIN_TAB_TOKEN_STORAGE_KEY);
          window.location.replace("/admin/access-denied");
          return;
        }

        if (!res.ok || !data.ok) {
          sessionStorage.removeItem(ADMIN_TAB_TOKEN_STORAGE_KEY);
          setStatusMessage("Re-authentication required. Redirecting...");
          await signOut().catch(() => null);
          window.location.replace("/admin/login?reason=session_required");
          return;
        }

        if (typeof BroadcastChannel !== "undefined") {
          const channel = new BroadcastChannel(ADMIN_BROADCAST_CHANNEL);
          const msg: AdminBroadcastMessage = { type: "SIGNED_IN" };
          channel.postMessage(msg);
          channel.close();
        }

        window.location.replace("/admin");
      } catch {
        if (!cancelled) {
          sessionStorage.removeItem(ADMIN_TAB_TOKEN_STORAGE_KEY);
          window.location.replace("/admin/login?reason=session_required");
        }
      }
    }

    establishGate();

    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, signOut]);

  return (
    <div className="min-h-dvh bg-[var(--surface-subtle)] flex items-center justify-center p-4 kreva-surface-grid">
      <div className="w-full max-w-sm bg-white border border-[var(--border)] rounded-2xl p-8 text-center shadow-sm">
        <div className="flex justify-center mb-6">
          <KrevaLogo variant="full" surface="light" size="navbar" href="/" />
        </div>
        <div className="w-8 h-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm font-semibold text-[var(--navy)]">
          {statusMessage}
        </p>
        <p className="text-xs text-[var(--subtle)] mt-2">
          Verifying credentials and issuing encrypted tab gate...
        </p>
      </div>
    </div>
  );
}

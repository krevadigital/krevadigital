"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Clock, LogOut, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ADMIN_BROADCAST_CHANNEL,
  type AdminBroadcastMessage,
} from "@/lib/admin-session-constants";

interface AdminSessionGuardProps {
  idleMinutes: number;
  userEmail: string;
  children: React.ReactNode;
}

const HEARTBEAT_INTERVAL_MS = 60 * 1000;
const MIN_HEARTBEAT_COOLDOWN_MS = 15 * 1000;
const WARNING_LEAD_SECONDS = 60;

export function AdminSessionGuard({
  idleMinutes,
  userEmail,
  children,
}: AdminSessionGuardProps) {
  const [warningSecondsLeft, setWarningSecondsLeft] = useState<number | null>(
    null
  );

  const lastActivityRef = useRef<number>(0);
  const signingOutRef = useRef<boolean>(false);
  const heartbeatInFlightRef = useRef<boolean>(false);
  const lastHeartbeatAtRef = useRef<number>(0);
  const channelRef = useRef<BroadcastChannel | null>(null);

  const performLogout = useCallback(
    async (
      reason: "manual" | "idle_timeout" | "session_expired" | "signed_out",
      broadcast = true
    ) => {
      if (signingOutRef.current) return;
      signingOutRef.current = true;

      if (broadcast && channelRef.current) {
        try {
          const msg: AdminBroadcastMessage = { type: "SIGNED_OUT", reason };
          channelRef.current.postMessage(msg);
        } catch {
          // ignore
        }
      }

      if (reason === "idle_timeout" || reason === "manual") {
        await fetch("/api/admin/session/logout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            reason: reason === "idle_timeout" ? "idle_timeout" : "manual",
          }),
        }).catch(() => null);
      }

      window.location.replace(`/admin/login?reason=${encodeURIComponent(reason)}`);
    },
    []
  );

  const sendHeartbeat = useCallback(
    async (force = false) => {
      if (signingOutRef.current || heartbeatInFlightRef.current) return;

      const now = Date.now();
      if (!force && now - lastHeartbeatAtRef.current < MIN_HEARTBEAT_COOLDOWN_MS) {
        return;
      }

      heartbeatInFlightRef.current = true;
      lastHeartbeatAtRef.current = now;

      try {
        const res = await fetch("/api/admin/session/heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
        });

        if (res.status === 401 || res.status === 403) {
          void performLogout("session_expired", true);
        }
        // Ignore 503 transient DB hiccups so temporary pool/network blips don't force logout
      } catch {
        // Transient network hiccup; next tick retries
      } finally {
        heartbeatInFlightRef.current = false;
      }
    },
    [performLogout]
  );

  // 1. BroadcastChannel instant sign-out sync across all admin tabs
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(ADMIN_BROADCAST_CHANNEL);
    channelRef.current = channel;

    channel.onmessage = (event: MessageEvent<AdminBroadcastMessage>) => {
      if (event.data?.type === "SIGNED_OUT") {
        void performLogout("signed_out", false);
      }
    };

    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [performLogout]);

  // 2. Guard browser Back/Forward cache (bfcache) restoration
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        window.location.reload();
      }
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  // 3. Activity tracker + 60-second idle expiration dialog + auto sign-out
  useEffect(() => {
    lastActivityRef.current = Date.now();
    const totalIdleSeconds = Math.max(60, idleMinutes * 60);
    const warningThresholdMs = Math.max(
      10 * 1000,
      (totalIdleSeconds - WARNING_LEAD_SECONDS) * 1000
    );
    const totalIdleMs = totalIdleSeconds * 1000;

    let throttleTs = 0;
    const recordActivity = () => {
      const now = Date.now();
      if (now - throttleTs < 1000) return;
      throttleTs = now;
      lastActivityRef.current = now;
      setWarningSecondsLeft((prev) => (prev !== null ? null : prev));
    };

    const activityEvents: Array<keyof WindowEventMap> = [
      "mousemove",
      "mousedown",
      "keydown",
      "touchstart",
      "scroll",
    ];
    for (const evt of activityEvents) {
      window.addEventListener(evt, recordActivity, { passive: true });
    }

    const timer = window.setInterval(() => {
      if (signingOutRef.current) return;
      const idleElapsed = Date.now() - lastActivityRef.current;

      if (idleElapsed >= totalIdleMs) {
        setWarningSecondsLeft(0);
        void performLogout("idle_timeout", true);
        return;
      }

      if (idleElapsed >= warningThresholdMs) {
        const remaining = Math.max(
          1,
          Math.ceil((totalIdleMs - idleElapsed) / 1000)
        );
        setWarningSecondsLeft(remaining);
      }
    }, 1000);

    return () => {
      window.clearInterval(timer);
      for (const evt of activityEvents) {
        window.removeEventListener(evt, recordActivity);
      }
    };
  }, [idleMinutes, performLogout]);

  // 4. Periodic 60-second authenticated heartbeat (visible tabs only) + visibility wakeup check
  useEffect(() => {
    lastHeartbeatAtRef.current = Date.now();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void sendHeartbeat(false);
      }
    }, HEARTBEAT_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void sendHeartbeat(false);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [sendHeartbeat]);

  const handleStaySignedIn = () => {
    lastActivityRef.current = Date.now();
    setWarningSecondsLeft(null);
    void sendHeartbeat(true);
  };

  return (
    <>
      {children}

      {warningSecondsLeft !== null && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="idle-warning-title"
          aria-describedby="idle-warning-desc"
          className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-[var(--border)] rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h2
                  id="idle-warning-title"
                  className="text-base font-bold text-[var(--navy)]"
                >
                  Session expiring in {warningSecondsLeft} second
                  {warningSecondsLeft === 1 ? "" : "s"}
                </h2>
                <p className="text-xs text-[var(--subtle)]">{userEmail}</p>
              </div>
            </div>

            <p
              id="idle-warning-desc"
              className="text-sm text-[var(--muted)] leading-relaxed mb-6"
            >
              No activity has been detected. For administrator security, your
              session will automatically sign out when the timer reaches zero.
            </p>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => void performLogout("manual", true)}
                className="min-h-[44px] gap-2"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign out now</span>
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={handleStaySignedIn}
                className="min-h-[44px] gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)]"
              >
                <Clock className="w-4 h-4" />
                <span>Stay signed in</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

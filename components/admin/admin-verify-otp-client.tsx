"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Loader2,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_BROADCAST_CHANNEL, type AdminBroadcastMessage } from "@/lib/admin-session-constants";

interface AdminVerifyOtpClientProps {
  maskedEmail: string;
  initialExpiresAtIso: string;
  initialCooldownSeconds: number;
}

export function AdminVerifyOtpClient({
  maskedEmail,
  initialExpiresAtIso,
  initialCooldownSeconds,
}: AdminVerifyOtpClientProps) {
  const [digits, setDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const [expiresAtMs, setExpiresAtMs] = useState<number>(() =>
    new Date(initialExpiresAtIso).getTime()
  );
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    Math.max(0, Math.ceil((new Date(initialExpiresAtIso).getTime() - Date.now()) / 1000))
  );
  const [cooldown, setCooldown] = useState<number>(initialCooldownSeconds);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000));
      setSecondsLeft(remaining);
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAtMs]);

  const otpValue = digits.join("");
  const isExpired = secondsLeft <= 0;

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const submitOtp = async (code: string) => {
    if (verifying || code.length !== 6) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setVerifying(true);

    try {
      const res = await fetch("/api/admin/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ otp: code }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
        code?: string;
      };

      if (res.ok && data.ok) {
        try {
          if (typeof BroadcastChannel !== "undefined") {
            const channel = new BroadcastChannel(ADMIN_BROADCAST_CHANNEL);
            const msg: AdminBroadcastMessage = { type: "SIGNED_IN" };
            channel.postMessage(msg);
            channel.close();
          }
        } catch {
          // ignore
        }
        window.location.replace(data.redirectTo || "/admin");
        return;
      }

      if (data.code === "NO_PENDING_SESSION" || data.code === "OTP_LOCKED" || data.code === "OTP_INVALID") {
        setErrorMsg(data.error || "Please sign in again.");
        setVerifying(false);
        setTimeout(() => {
          window.location.replace("/admin/login?reason=otp_required");
        }, 1400);
        return;
      }

      setErrorMsg(data.error || "Invalid verification code.");
      setDigits(["", "", "", "", "", ""]);
      setVerifying(false);
      inputRefs.current[0]?.focus();
    } catch {
      setErrorMsg("Network error while verifying code. Please try again.");
      setVerifying(false);
    }
  };

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < 6; i += 1) {
        next[i] = cleaned[i] || "";
      }
      setDigits(next);
      const focusIdx = Math.min(5, cleaned.length - 1);
      inputRefs.current[focusIdx]?.focus();
      if (cleaned.length >= 6) {
        void submitOtp(cleaned.slice(0, 6));
      }
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    } else if (next.every((d) => d.length === 1)) {
      void submitOtp(next.join(""));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    const next = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setDigits(next);
    const focusIdx = Math.min(5, pasted.length - 1);
    inputRefs.current[focusIdx]?.focus();
    if (pasted.length === 6) {
      void submitOtp(pasted);
    }
  };

  const handleResend = async () => {
    if (resending || cooldown > 0) return;
    setErrorMsg(null);
    setInfoMsg(null);
    setResending(true);

    try {
      const res = await fetch("/api/admin/auth/resend-otp", {
        method: "POST",
        credentials: "same-origin",
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        cooldownSeconds?: number;
        retryAfterSeconds?: number;
        expiresAt?: string;
        code?: string;
      };

      if (!res.ok || !data.ok) {
        if (data.retryAfterSeconds) {
          setCooldown(data.retryAfterSeconds);
        }
        setErrorMsg(data.error || "Could not resend verification code.");
        if (data.code === "OTP_LOCKED" || data.code === "NO_PENDING_SESSION" || data.code === "OTP_INVALID") {
          setTimeout(() => {
            window.location.replace("/admin/login?reason=otp_required");
          }, 1400);
        }
        setResending(false);
        return;
      }

      if (data.expiresAt) {
        const nextExp = new Date(data.expiresAt).getTime();
        setExpiresAtMs(nextExp);
        setSecondsLeft(Math.max(0, Math.ceil((nextExp - Date.now()) / 1000)));
      }
      setCooldown(data.cooldownSeconds ?? 60);
      setDigits(["", "", "", "", "", ""]);
      setInfoMsg("A new 6-digit verification code has been sent to your email.");
      inputRefs.current[0]?.focus();
    } catch {
      setErrorMsg("Network error while resending code.");
    } finally {
      setResending(false);
    }
  };

  const handleBackToLogin = async () => {
    setCancelling(true);
    await fetch("/api/admin/auth/clear-otp", {
      method: "POST",
      credentials: "same-origin",
    }).catch(() => null);
    window.location.replace("/admin/login");
  };

  return (
    <div className="bg-white border border-[var(--border)] rounded-2xl shadow-sm p-6 sm:p-8 space-y-5">
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--accent)] shrink-0">
          <MailCheck className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[var(--navy)] tracking-tight">
            Verify Your Email Code
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] mt-1 leading-relaxed">
            We sent a 6-digit verification code to{" "}
            <span className="font-semibold text-[var(--navy)]">{maskedEmail}</span>.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] text-xs">
        <span className="flex items-center gap-1.5 text-[var(--muted)] font-medium">
          <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>{isExpired ? "Code expired" : "Code expires in"}</span>
        </span>
        <span
          className={`font-mono font-bold ${
            isExpired
              ? "text-red-600"
              : secondsLeft <= 60
                ? "text-amber-700"
                : "text-[var(--navy)]"
          }`}
        >
          {formatTimer(secondsLeft)}
        </span>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs sm:text-sm text-red-700"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs sm:text-sm text-emerald-800"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{infoMsg}</span>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitOtp(otpValue);
        }}
        className="space-y-5"
      >
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[var(--navy)] mb-2.5">
            6-Digit Verification Code
          </label>
          <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={idx === 0 ? "one-time-code" : "off"}
                maxLength={6}
                disabled={verifying}
                aria-label={`Verification digit ${idx + 1}`}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onPaste={handlePaste}
                className="h-12 sm:h-14 w-full rounded-xl border border-[var(--border-strong)] bg-white text-center font-mono text-lg sm:text-xl font-bold text-[var(--navy)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20 disabled:opacity-50"
              />
            ))}
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={verifying || otpValue.length !== 6 || isExpired}
          className="w-full gap-2"
        >
          {verifying ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verifying code...</span>
            </>
          ) : (
            <span>Verify &amp; Enter Dashboard</span>
          )}
        </Button>
      </form>

      <div className="pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || cooldown > 0 || verifying}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] disabled:text-[var(--subtle)] disabled:cursor-not-allowed cursor-pointer min-h-[40px]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`} />
          <span>
            {resending
              ? "Sending code..."
              : cooldown > 0
                ? `Resend code in ${cooldown}s`
                : "Resend verification code"}
          </span>
        </button>

        <button
          type="button"
          onClick={handleBackToLogin}
          disabled={cancelling || verifying}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] hover:text-[var(--navy)] cursor-pointer min-h-[40px]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </button>
      </div>
    </div>
  );
}

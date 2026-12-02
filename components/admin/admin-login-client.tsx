"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ADMIN_BROADCAST_CHANNEL,
  type AdminBroadcastMessage,
} from "@/lib/admin-session-constants";

interface AdminLoginClientProps {
  reason?: string;
}

const REASON_MESSAGES: Record<
  string,
  { text: string; tone: "info" | "success" | "warning" }
> = {
  idle_timeout: {
    text: "Your admin session timed out due to inactivity. Please sign in again.",
    tone: "info",
  },
  signed_out: {
    text: "You have been securely signed out of the admin portal.",
    tone: "info",
  },
  session_expired: {
    text: "Your admin session expired or was revoked. Please sign in again.",
    tone: "info",
  },
  account_disabled: {
    text: "Your administrator account has been disabled.",
    tone: "warning",
  },
  auth_required: {
    text: "Please sign in with an authorized administrator account.",
    tone: "info",
  },
  otp_required: {
    text: "Enter your credentials to receive a 6-digit email verification code.",
    tone: "info",
  },
  password_reset: {
    text: "Your password has been updated. Sign in with your new password.",
    tone: "success",
  },
  setup_complete: {
    text: "Your administrator account is verified and ready. Sign in below.",
    tone: "success",
  },
};

export function AdminLoginClient({ reason }: AdminLoginClientProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const reasonBanner = reason ? REASON_MESSAGES[reason] : undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: email.trim(),
          password,
          rememberMe,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        requiresOtp?: boolean;
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Invalid email or password.");
        setSubmitting(false);
        return;
      }

      if (data.requiresOtp === false) {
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

      router.push(data.redirectTo || "/admin/verify-otp");
    } catch {
      setErrorMsg("Network error while signing in. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {reasonBanner && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs sm:text-sm ${
            reasonBanner.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : reasonBanner.tone === "warning"
                ? "border-red-200 bg-red-50 text-red-900"
                : "border-blue-200 bg-blue-50/90 text-[var(--navy)]"
          }`}
        >
          {reasonBanner.tone === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : reason === "idle_timeout" ? (
            <Clock className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
          ) : reasonBanner.tone === "warning" ? (
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
          )}
          <span>{reasonBanner.text}</span>
        </div>
      )}

      <div className="bg-white border border-[var(--border)] rounded-2xl shadow-sm p-6 sm:p-8">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-[var(--navy)] tracking-tight">
            Administrator Sign In
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
            Sign in with your authorized KREVA administrator credentials.
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs sm:text-sm text-red-700"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="admin-email">Email Address</Label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[var(--subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                disabled={submitting}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@krevadigital.com"
                className="pl-10"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label htmlFor="admin-password" className="mb-0">
                Password
              </Label>
              <Link
                href="/admin/forgot-password"
                className="text-xs font-semibold text-[var(--accent)] hover:text-[var(--accent-hover)] hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[var(--subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="admin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                disabled={submitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="pl-10 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md text-[var(--subtle)] hover:text-[var(--navy)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                disabled={submitting}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-[var(--border-strong)] text-[var(--accent)] focus:ring-[var(--accent)] cursor-pointer"
              />
              <span className="text-xs sm:text-sm text-[var(--muted)] font-medium">
                Remember this device for 7 days
              </span>
            </label>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={submitting}
            className="w-full mt-2 gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying credentials...</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}

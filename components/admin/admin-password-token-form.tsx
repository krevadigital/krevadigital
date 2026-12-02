"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AdminPasswordTokenFormProps {
  token: string;
  mode: "reset" | "setup";
  adminEmail?: string;
}

export function AdminPasswordTokenForm({
  token,
  mode,
  adminEmail,
}: AdminPasswordTokenFormProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const checks = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(password) },
    { label: "One lowercase letter", met: /[a-z]/.test(password) },
    { label: "One number", met: /[0-9]/.test(password) },
    { label: "One special character", met: /[^A-Za-z0-9]/.test(password) },
  ];

  const allChecksMet = checks.every((c) => c.met);
  const endpoint =
    mode === "setup"
      ? "/api/admin/auth/setup-password"
      : "/api/admin/auth/reset-password";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    if (!allChecksMet) {
      setErrorMsg("Please satisfy all password complexity requirements.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ token, password, confirmPassword }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        redirectTo?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setErrorMsg(data.error || "Unable to update password.");
        setSubmitting(false);
        return;
      }

      window.location.replace(
        data.redirectTo ||
          (mode === "setup"
            ? "/admin/login?reason=setup_complete"
            : "/admin/login?reason=password_reset")
      );
    } catch {
      setErrorMsg("Network error. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white border border-[var(--border)] rounded-2xl shadow-sm p-6 sm:p-8 space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[var(--navy)] tracking-tight">
          {mode === "setup" ? "Verify Email & Set Password" : "Create New Password"}
        </h1>
        <p className="text-xs sm:text-sm text-[var(--muted)] mt-1 leading-relaxed">
          {mode === "setup"
            ? `Confirm your administrator password for ${adminEmail || "your account"} to verify your email and activate portal access.`
            : "Choose a strong new password for your administrator account. All existing sessions will be signed out."}
        </p>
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="new-password">New Password</Label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[var(--subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              id="new-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              disabled={submitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter strong password"
              className="pl-10 pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md text-[var(--subtle)] hover:text-[var(--navy)] cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <div>
          <Label htmlFor="confirm-password">Confirm Password</Label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[var(--subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              disabled={submitting}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="pl-10"
            />
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-1.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--navy)] mb-1">
            Password Requirements
          </p>
          {checks.map((c) => (
            <div
              key={c.label}
              className={`flex items-center gap-2 text-xs ${
                c.met ? "text-emerald-700 font-medium" : "text-[var(--muted)]"
              }`}
            >
              <Check
                className={`w-3.5 h-3.5 shrink-0 ${
                  c.met ? "text-emerald-600" : "text-[var(--subtle)] opacity-40"
                }`}
              />
              <span>{c.label}</span>
            </div>
          ))}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={submitting || !allChecksMet || password !== confirmPassword}
          className="w-full gap-2"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving password...</span>
            </>
          ) : (
            <span>
              {mode === "setup" ? "Verify & Activate Account" : "Save New Password"}
            </span>
          )}
        </Button>

        <div className="text-center pt-1">
          <Link
            href="/admin/login"
            className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--navy)]"
          >
            Cancel and return to sign in
          </Link>
        </div>
      </form>
    </div>
  );
}

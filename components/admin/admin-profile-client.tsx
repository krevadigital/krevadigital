"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  Shield,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { changeOwnPassword, toggleOwnOtp, updateOwnProfile } from "@/actions/profile";
import { AdminAvatar } from "@/components/admin/admin-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AdminProfileClientProps {
  profile: {
    id: string;
    name: string;
    email: string;
    role: string;
    profileImage: string | null;
    emailVerified: boolean;
    otpEnabled: boolean;
    createdAtIso: string;
    lastLoginAtIso: string | null;
  };
}

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function AdminProfileClient({ profile }: AdminProfileClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(profile.name);
  const [savedName, setSavedName] = useState(profile.name);
  const [savingName, setSavingName] = useState(false);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    profile.profileImage
  );
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [confirmRemoveOpen, setConfirmRemoveOpen] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [otpEnabled, setOtpEnabled] = useState(profile.otpEnabled);
  const [togglingOtp, setTogglingOtp] = useState(false);

  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    const handleToggleOtp = async () => {
    if (togglingOtp) return;
    const next = !otpEnabled;
    setTogglingOtp(true);
    setFeedback(null);

    try {
      const res = await toggleOwnOtp(next);
      setOtpEnabled(res.otpEnabled);
      setFeedback({
        tone: "success",
        text: res.otpEnabled
          ? "Email OTP verification is now ON. A 6-digit code will be sent to your email when you sign in."
          : "Email OTP verification is now OFF. You can sign in directly without an email OTP code.",
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "error",
        text:
          err instanceof Error
            ? err.message
            : "Failed to update email OTP setting.",
      });
    } finally {
      setTogglingOtp(false);
    }
  };

  return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const pwChecks = [
    { label: "At least 8 characters", met: newPassword.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(newPassword) },
    { label: "One lowercase letter", met: /[a-z]/.test(newPassword) },
    { label: "One number", met: /[0-9]/.test(newPassword) },
    { label: "One special character", met: /[^A-Za-z0-9]/.test(newPassword) },
  ];
  const allPwChecksMet = pwChecks.every((c) => c.met);

  const formatDate = (iso: string | null) => {
    if (!iso) return "First active session";
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setFeedback(null);

    if (!ALLOWED_TYPES.has(file.type)) {
      setFeedback({
        tone: "error",
        text: "Unsupported file format. Please choose a JPG, PNG, or WebP image.",
      });
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setFeedback({
        tone: "error",
        text: "Profile picture must be 2 MB or smaller.",
      });
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setPendingFile(file);
    setPreviewUrl(objectUrl);
  };

  const cancelPreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPendingFile(null);
    setPreviewUrl(null);
  };

  const handleSaveAvatar = async () => {
    if (!pendingFile || uploadingAvatar) return;
    setUploadingAvatar(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", pendingFile);

      const res = await fetch("/api/admin/profile/avatar", {
        method: "POST",
        credentials: "same-origin",
        body: formData,
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        profileImage?: string;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.profileImage) {
        setFeedback({
          tone: "error",
          text: data.error || "Failed to upload profile picture.",
        });
        setUploadingAvatar(false);
        return;
      }

      setAvatarUrl(data.profileImage);
      cancelPreview();
      setFeedback({
        tone: "success",
        text: "Profile picture updated successfully.",
      });
      router.refresh();
    } catch {
      setFeedback({
        tone: "error",
        text: "Network error while uploading profile picture.",
      });
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (removingAvatar) return;
    setRemovingAvatar(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/profile/avatar", {
        method: "DELETE",
        credentials: "same-origin",
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setFeedback({
          tone: "error",
          text: data.error || "Failed to remove profile picture.",
        });
        setConfirmRemoveOpen(false);
        setRemovingAvatar(false);
        return;
      }

      setAvatarUrl(null);
      cancelPreview();
      setConfirmRemoveOpen(false);
      setFeedback({
        tone: "success",
        text: "Profile picture removed.",
      });
      router.refresh();
    } catch {
      setFeedback({
        tone: "error",
        text: "Network error while removing profile picture.",
      });
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingName) return;
    setFeedback(null);
    setSavingName(true);

    try {
      const res = await updateOwnProfile({ name });
      setSavedName(res.name);
      setName(res.name);
      setFeedback({
        tone: "success",
        text: "Administrator name updated.",
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Failed to update name.",
      });
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (changingPassword) return;
    setFeedback(null);

    if (!allPwChecksMet) {
      setFeedback({
        tone: "error",
        text: "New password does not meet all security requirements.",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setFeedback({
        tone: "error",
        text: "New passwords do not match.",
      });
      return;
    }

    setChangingPassword(true);

    try {
      await changeOwnPassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setFeedback({
        tone: "success",
        text: "Password updated successfully. Other active sessions were signed out.",
      });
    } catch (err) {
      setFeedback({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Failed to update password.",
      });
    } finally {
      setChangingPassword(false);
    }
  };

  const handleToggleOtp = async () => {
    if (togglingOtp) return;
    const next = !otpEnabled;
    setTogglingOtp(true);
    setFeedback(null);

    try {
      const res = await toggleOwnOtp(next);
      setOtpEnabled(res.otpEnabled);
      setFeedback({
        tone: "success",
        text: res.otpEnabled
          ? "Email OTP verification is now ON. A 6-digit code will be sent to your email when you sign in."
          : "Email OTP verification is now OFF. You can sign in directly without an email OTP code.",
      });
      router.refresh();
    } catch (err) {
      setFeedback({
        tone: "error",
        text:
          err instanceof Error
            ? err.message
            : "Failed to update email OTP setting.",
      });
    } finally {
      setTogglingOtp(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="status"
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm ${
            feedback.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {feedback.tone === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Avatar & Account Metadata */}
        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle>Profile Picture</CardTitle>
              <CardDescription>
                JPG, PNG, or WebP up to 2 MB. Hosted securely on Cloudinary.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-5">
              <div className="flex flex-col sm:flex-row items-center gap-5">
                <div className="relative">
                  <AdminAvatar
                    name={savedName}
                    email={profile.email}
                    src={previewUrl || avatarUrl}
                    size="xl"
                    className={
                      previewUrl ? "ring-2 ring-[var(--accent)] ring-offset-2" : ""
                    }
                  />
                  {previewUrl && (
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[var(--accent)] text-white text-[10px] font-semibold whitespace-nowrap shadow-xs">
                      Preview
                    </span>
                  )}
                </div>

                <div className="space-y-2 text-center sm:text-left min-w-0">
                  <p className="font-bold text-base text-[var(--navy)] truncate">
                    {savedName}
                  </p>
                  <p className="text-xs text-[var(--muted)] truncate">
                    {profile.email}
                  </p>
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <Badge
                      variant={
                        profile.role === "SUPER_ADMIN" ? "default" : "secondary"
                      }
                    >
                      {profile.role}
                    </Badge>
                    {profile.emailVerified && (
                      <Badge variant="success">Verified</Badge>
                    )}
                  </div>
                </div>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileSelected}
                className="hidden"
              />

              {previewUrl ? (
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    disabled={uploadingAvatar}
                    onClick={handleSaveAvatar}
                    className="gap-2 flex-1"
                  >
                    {uploadingAvatar ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>Save Profile Picture</span>
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={uploadingAvatar}
                    onClick={cancelPreview}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    className="gap-2 flex-1"
                  >
                    <Camera className="w-4 h-4" />
                    <span>
                      {avatarUrl ? "Replace Photo" : "Upload Photo"}
                    </span>
                  </Button>

                  {avatarUrl && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setConfirmRemoveOpen(true)}
                      className="gap-1.5 text-red-700 border-red-200 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Remove</span>
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle>Account Metadata</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4 text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--border)]">
                <span className="flex items-center gap-2 text-[var(--muted)]">
                  <Mail className="w-4 h-4 text-[var(--accent)]" />
                  <span>Email</span>
                </span>
                <span className="font-semibold text-[var(--navy)] truncate">
                  {profile.email}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--border)]">
                <span className="flex items-center gap-2 text-[var(--muted)]">
                  <Shield className="w-4 h-4 text-[var(--accent)]" />
                  <span>Role</span>
                </span>
                <Badge
                  variant={
                    profile.role === "SUPER_ADMIN" ? "default" : "secondary"
                  }
                >
                  {profile.role}
                </Badge>
              </div>

              <div className="flex items-center justify-between gap-4 pb-3 border-b border-[var(--border)]">
                <span className="flex items-center gap-2 text-[var(--muted)]">
                  <Calendar className="w-4 h-4 text-[var(--accent)]" />
                  <span>Account Created</span>
                </span>
                <span className="font-medium text-[var(--navy)] text-right">
                  {formatDate(profile.createdAtIso)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-[var(--muted)]">
                  <Clock className="w-4 h-4 text-[var(--accent)]" />
                  <span>Last Login</span>
                </span>
                <span className="font-medium text-[var(--navy)] text-right">
                  {formatDate(profile.lastLoginAtIso)}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Edit Details & Change Password */}
        <div className="lg:col-span-7 space-y-6">
          <Card>
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle>Administrator Details</CardTitle>
              <CardDescription>
                Update your display name shown across the dashboard and audit
                logs.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleSaveName} className="space-y-4">
                <div>
                  <Label htmlFor="profile-name">Full Name</Label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[var(--subtle)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      id="profile-name"
                      required
                      minLength={2}
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="profile-email">Email Address</Label>
                  <Input
                    id="profile-email"
                    type="email"
                    disabled
                    value={profile.email}
                    className="bg-[var(--surface-subtle)]"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={savingName || name.trim() === savedName}
                  >
                    {savingName ? "Saving..." : "Save Profile"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
                <span>Email OTP Verification (2FA)</span>
              </CardTitle>
              <CardDescription>
                Control whether a 6-digit verification code is sent to your
                email on sign-in.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--navy)]">
                      Login Email OTP
                    </span>
                    <Badge variant={otpEnabled ? "success" : "secondary"}>
                      {otpEnabled ? "ON" : "OFF"}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--muted)] leading-relaxed">
                    {otpEnabled
                      ? "When ON, signing in sends a 6-digit one-time code to your email via Gmail SMTP."
                      : "When OFF, no OTP email is sent during sign-in (password authentication only)."}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={otpEnabled}
                  aria-label="Toggle login email OTP verification"
                  disabled={togglingOtp}
                  onClick={handleToggleOtp}
                  className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                    otpEnabled
                      ? "bg-[var(--accent)] border-[var(--accent)]"
                      : "bg-slate-200 border-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                      otpEnabled ? "translate-x-7" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[var(--accent)]" />
                <span>Change Password</span>
              </CardTitle>
              <CardDescription>
                Updating your password automatically signs out any other active
                devices.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <Label htmlFor="current-password">Current Password</Label>
                  <div className="relative">
                    <Input
                      id="current-password"
                      type={showPasswords ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter your current password"
                      className="pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords((p) => !p)}
                      aria-label={
                        showPasswords ? "Hide passwords" : "Show passwords"
                      }
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md text-[var(--subtle)] cursor-pointer"
                    >
                      {showPasswords ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="new-password">New Password</Label>
                    <Input
                      id="new-password"
                      type={showPasswords ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Create strong password"
                    />
                  </div>
                  <div>
                    <Label htmlFor="confirm-new-password">
                      Confirm New Password
                    </Label>
                    <Input
                      id="confirm-new-password"
                      type={showPasswords ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {pwChecks.map((c) => (
                    <div
                      key={c.label}
                      className={`flex items-center gap-2 text-xs ${
                        c.met
                          ? "text-emerald-700 font-medium"
                          : "text-[var(--muted)]"
                      }`}
                    >
                      <Check
                        className={`w-3.5 h-3.5 shrink-0 ${
                          c.met
                            ? "text-emerald-600"
                            : "text-[var(--subtle)] opacity-40"
                        }`}
                      />
                      <span>{c.label}</span>
                    </div>
                  ))}
                </div>

                <div className="flex justify-end pt-1">
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={
                      changingPassword ||
                      !currentPassword ||
                      !allPwChecksMet ||
                      newPassword !== confirmPassword
                    }
                  >
                    {changingPassword ? "Updating..." : "Update Password"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Confirm Remove Profile Picture Dialog */}
      {confirmRemoveOpen && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-sm bg-white border border-[var(--border)] rounded-2xl shadow-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[var(--navy)]">
              Remove Profile Picture?
            </h2>
            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
              Your profile picture will be removed from the dashboard header and
              Cloudinary storage. Your initials avatar will be shown instead.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                disabled={removingAvatar}
                onClick={() => setConfirmRemoveOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={removingAvatar}
                onClick={handleRemoveAvatar}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {removingAvatar ? "Removing..." : "Remove Photo"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

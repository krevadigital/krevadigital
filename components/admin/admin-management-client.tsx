"use client";

import React, { useMemo, useState } from "react";
import { AdminRole, AdminStatus } from "@prisma/client";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Mail,
  Plus,
  Search,
  Send,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import {
  createAdmin,
  deleteAdmin,
  resendAdminInvitation,
  resetAdminPassword,
  toggleAdminOtp,
  toggleAdminStatus,
  updateAdmin,
  type AdminRecordDTO,
} from "@/actions/admins";
import { AdminAvatar } from "@/components/admin/admin-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AdminManagementClientProps {
  initialAdmins: AdminRecordDTO[];
  currentAdminId: string;
}

type ConfirmActionState =
  | {
      type: "toggle_status";
      admin: AdminRecordDTO;
      nextStatus: AdminStatus;
    }
  | {
      type: "delete";
      admin: AdminRecordDTO;
    }
  | null;

export function AdminManagementClient({
  initialAdmins,
  currentAdminId,
}: AdminManagementClientProps) {
  const [admins, setAdmins] = useState<AdminRecordDTO[]>(initialAdmins);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | AdminRole>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AdminStatus>("ALL");

  const [banner, setBanner] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  // Add Admin modal state
  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addRole, setAddRole] = useState<AdminRole>(AdminRole.ADMIN);
  const [addAuthorizeSuper, setAddAuthorizeSuper] = useState(false);
  const [addPasswordMode, setAddPasswordMode] = useState<"generate" | "manual">(
    "generate"
  );
  const [addInitialPassword, setAddInitialPassword] = useState("");
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [addSubmitting, setAddSubmitting] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // One-time credential summary modal after creating an admin
  const [createdSummary, setCreatedSummary] = useState<{
    email: string;
    name: string;
    role: AdminRole;
    temporaryPassword: string | null;
    emailSent: boolean;
    emailError: string | null;
  } | null>(null);
  const [copiedTempPw, setCopiedTempPw] = useState(false);

  // Edit Admin modal state
  const [editTarget, setEditTarget] = useState<AdminRecordDTO | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editRole, setEditRole] = useState<AdminRole>(AdminRole.ADMIN);
  const [editAuthorizeSuper, setEditAuthorizeSuper] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Reset Password modal state
  const [resetTarget, setResetTarget] = useState<AdminRecordDTO | null>(null);
  const [resetMode, setResetMode] = useState<"send_link" | "set_password">(
    "send_link"
  );
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [showResetPw, setShowResetPw] = useState(false);
  const [resetSubmitting, setResetSubmitting] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);

  // Confirmation modal state
  const [confirmAction, setConfirmAction] = useState<ConfirmActionState>(null);
  const [confirmSubmitting, setConfirmSubmitting] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [togglingOtpId, setTogglingOtpId] = useState<string | null>(null);

  const activeSuperAdminCount = useMemo(
    () =>
      admins.filter(
        (a) =>
          a.role === AdminRole.SUPER_ADMIN && a.status === AdminStatus.ACTIVE
      ).length,
    [admins]
  );

  const stats = useMemo(() => {
    return {
      total: admins.length,
      active: admins.filter((a) => a.status === AdminStatus.ACTIVE).length,
      superAdmins: admins.filter((a) => a.role === AdminRole.SUPER_ADMIN).length,
      unverified: admins.filter((a) => !a.emailVerified).length,
    };
  }, [admins]);

  const filteredAdmins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return admins.filter((a) => {
      if (roleFilter !== "ALL" && a.role !== roleFilter) return false;
      if (statusFilter !== "ALL" && a.status !== statusFilter) return false;
      if (!q) return true;
      const handleToggleAdminOtp = async (admin: AdminRecordDTO) => {
    if (togglingOtpId) return;
    setTogglingOtpId(admin.id);
    setBanner(null);
    try {
      const res = await toggleAdminOtp(admin.id, !admin.otpEnabled);
      setAdmins((prev) =>
        prev.map((a) => (a.id === res.admin.id ? res.admin : a))
      );
      setBanner({
        tone: "success",
        text: `Email OTP is now ${res.admin.otpEnabled ? "ON" : "OFF"} for ${res.admin.email}.`,
      });
    } catch (err) {
      setBanner({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Failed to update OTP setting.",
      });
    } finally {
      setTogglingOtpId(null);
    }
  };

  return (
        a.name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q)
      );
    });
  }, [admins, roleFilter, searchQuery, statusFilter]);

  const isLastActiveSuperAdmin = (admin: AdminRecordDTO) =>
    admin.role === AdminRole.SUPER_ADMIN &&
    admin.status === AdminStatus.ACTIVE &&
    activeSuperAdminCount <= 1;

  const formatDate = (iso: string | null) => {
    if (!iso) return "Never";
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  };

  const resetAddForm = () => {
    setAddName("");
    setAddEmail("");
    setAddRole(AdminRole.ADMIN);
    setAddAuthorizeSuper(false);
    setAddPasswordMode("generate");
    setAddInitialPassword("");
    setShowAddPassword(false);
    setAddError(null);
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (addSubmitting) return;
    setAddError(null);
    setAddSubmitting(true);

    try {
      const result = await createAdmin({
        name: addName,
        email: addEmail,
        role: addRole,
        authorizeSuperAdmin: addAuthorizeSuper,
        passwordMode: addPasswordMode,
        initialPassword:
          addPasswordMode === "manual" ? addInitialPassword : undefined,
      });

      setAdmins((prev) => [result.admin, ...prev]);
      setAddOpen(false);
      setCreatedSummary({
        email: result.admin.email,
        name: result.admin.name,
        role: result.admin.role,
        temporaryPassword: result.temporaryPassword,
        emailSent: result.emailSent,
        emailError: result.emailError,
      });
      setCopiedTempPw(false);
      resetAddForm();
      setBanner({
        tone: "success",
        text: `Administrator ${result.admin.email} created.`,
      });
    } catch (err) {
      setAddError(
        err instanceof Error ? err.message : "Failed to create administrator."
      );
    } finally {
      setAddSubmitting(false);
    }
  };

  const openEditModal = (admin: AdminRecordDTO) => {
    setEditTarget(admin);
    setEditName(admin.name);
    setEditEmail(admin.email);
    setEditRole(admin.role);
    setEditAuthorizeSuper(admin.role === AdminRole.SUPER_ADMIN);
    setEditError(null);
  };

  const handleUpdateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || editSubmitting) return;
    setEditError(null);
    setEditSubmitting(true);

    try {
      const res = await updateAdmin(editTarget.id, {
        name: editName,
        email: editEmail,
        role: editRole,
        authorizeSuperAdmin: editAuthorizeSuper,
      });

      setAdmins((prev) =>
        prev.map((a) => (a.id === res.admin.id ? res.admin : a))
      );
      setEditTarget(null);
      setBanner({
        tone: "success",
        text: `Updated administrator details for ${res.admin.email}.`,
      });
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Failed to update administrator."
      );
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction || confirmSubmitting) return;
    setConfirmSubmitting(true);
    setBanner(null);

    try {
      if (confirmAction.type === "toggle_status") {
        const res = await toggleAdminStatus(
          confirmAction.admin.id,
          confirmAction.nextStatus
        );
        setAdmins((prev) =>
          prev.map((a) => (a.id === res.admin.id ? res.admin : a))
        );
        setBanner({
          tone: "success",
          text:
            confirmAction.nextStatus === AdminStatus.DISABLED
              ? `${res.admin.email} has been deactivated and all active sessions revoked.`
              : `${res.admin.email} has been activated.`,
        });
      } else {
        await deleteAdmin(confirmAction.admin.id);
        setAdmins((prev) =>
          prev.filter((a) => a.id !== confirmAction.admin.id)
        );
        setBanner({
          tone: "success",
          text: `Administrator ${confirmAction.admin.email} has been permanently deleted.`,
        });
      }
      setConfirmAction(null);
    } catch (err) {
      setBanner({
        tone: "error",
        text: err instanceof Error ? err.message : "Operation failed.",
      });
      setConfirmAction(null);
    } finally {
      setConfirmSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || resetSubmitting) return;
    setResetError(null);
    setResetSubmitting(true);

    try {
      const res = await resetAdminPassword(resetTarget.id, {
        mode: resetMode,
        newPassword:
          resetMode === "set_password" ? resetNewPassword : undefined,
      });
      setResetTarget(null);
      setResetNewPassword("");
      setBanner({ tone: "success", text: res.message });
    } catch (err) {
      setResetError(
        err instanceof Error ? err.message : "Failed to reset password."
      );
    } finally {
      setResetSubmitting(false);
    }
  };

  const handleResendInvite = async (admin: AdminRecordDTO) => {
    if (resendingId) return;
    setResendingId(admin.id);
    setBanner(null);

    try {
      const res = await resendAdminInvitation(admin.id);
      setBanner({ tone: "success", text: res.message });
    } catch (err) {
      setBanner({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Failed to resend invitation.",
      });
    } finally {
      setResendingId(null);
    }
  };

  const handleToggleAdminOtp = async (admin: AdminRecordDTO) => {
    if (togglingOtpId) return;
    setTogglingOtpId(admin.id);
    setBanner(null);
    try {
      const res = await toggleAdminOtp(admin.id, !admin.otpEnabled);
      setAdmins((prev) =>
        prev.map((a) => (a.id === res.admin.id ? res.admin : a))
      );
      setBanner({
        tone: "success",
        text: `Email OTP is now ${res.admin.otpEnabled ? "ON" : "OFF"} for ${res.admin.email}.`,
      });
    } catch (err) {
      setBanner({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Failed to update OTP setting.",
      });
    } finally {
      setTogglingOtpId(null);
    }
  };

  return (
    <div className="space-y-6">
      {banner && (
        <div
          role="status"
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm ${
            banner.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <div className="flex items-start gap-2.5">
            {banner.tone === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss notification"
            className="text-current opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card>
          <CardContent className="p-4 sm:p-5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--subtle)] block">
              Total Administrators
            </span>
            <span className="text-2xl font-bold text-[var(--navy)] mt-1 block">
              {stats.total}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--subtle)] block">
              Active Accounts
            </span>
            <span className="text-2xl font-bold text-emerald-700 mt-1 block">
              {stats.active}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--subtle)] block">
              Super Admins
            </span>
            <span className="text-2xl font-bold text-[var(--accent)] mt-1 block">
              {stats.superAdmins}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 sm:p-5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--subtle)] block">
              Pending Verification
            </span>
            <span className="text-2xl font-bold text-amber-700 mt-1 block">
              {stats.unverified}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Filter & Add Action Bar */}
      <Card className="p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[var(--subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or email..."
                className="pl-9"
              />
            </div>

            <select
              aria-label="Filter by role"
              value={roleFilter}
              onChange={(e) =>
                setRoleFilter(e.target.value as "ALL" | AdminRole)
              }
              className="min-h-[44px] rounded-lg border border-[var(--border)] bg-white px-3 text-sm text-[var(--navy)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="ALL">All Roles</option>
              <option value={AdminRole.SUPER_ADMIN}>Super Admin</option>
              <option value={AdminRole.ADMIN}>Admin</option>
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "ALL" | AdminStatus)
              }
              className="min-h-[44px] rounded-lg border border-[var(--border)] bg-white px-3 text-sm text-[var(--navy)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="ALL">All Statuses</option>
              <option value={AdminStatus.ACTIVE}>Active</option>
              <option value={AdminStatus.DISABLED}>Disabled</option>
            </select>
          </div>

          <Button
            type="button"
            variant="primary"
            onClick={() => {
              resetAddForm();
              setAddOpen(true);
            }}
            className="gap-2 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Administrator</span>
          </Button>
        </div>
      </Card>

      {/* Administrators List (Desktop Table + Mobile Cards) */}
      <Card>
        <CardContent className="p-0">
          {filteredAdmins.length === 0 ? (
            <div className="p-12 text-center text-sm text-[var(--subtle)]">
              No administrator accounts match your current filters.
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--subtle)]">
                      <th className="py-3.5 px-5">Administrator</th>
                      <th className="py-3.5 px-4">Role</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Verification</th>
                      <th className="py-3.5 px-4">Login OTP</th>
                      <th className="py-3.5 px-4">Created By</th>
                      <th className="py-3.5 px-4">Last Login</th>
                      <th className="py-3.5 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {filteredAdmins.map((admin) => {
                      const isSelf = admin.id === currentAdminId;
                      const protectLastSuper = isLastActiveSuperAdmin(admin);

                      const handleToggleAdminOtp = async (admin: AdminRecordDTO) => {
    if (togglingOtpId) return;
    setTogglingOtpId(admin.id);
    setBanner(null);
    try {
      const res = await toggleAdminOtp(admin.id, !admin.otpEnabled);
      setAdmins((prev) =>
        prev.map((a) => (a.id === res.admin.id ? res.admin : a))
      );
      setBanner({
        tone: "success",
        text: `Email OTP is now ${res.admin.otpEnabled ? "ON" : "OFF"} for ${res.admin.email}.`,
      });
    } catch (err) {
      setBanner({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Failed to update OTP setting.",
      });
    } finally {
      setTogglingOtpId(null);
    }
  };

  return (
                        <tr
                          key={admin.id}
                          className="hover:bg-[var(--surface-subtle)]/60 transition-colors"
                        >
                          <td className="py-4 px-5">
                            <div className="flex items-center gap-3 min-w-0">
                              <AdminAvatar
                                name={admin.name}
                                email={admin.email}
                                src={admin.profileImage}
                                size="md"
                              />
                              <div className="min-w-0">
                                <div className="font-semibold text-[var(--navy)] flex items-center gap-2">
                                  <span className="truncate">{admin.name}</span>
                                  {isSelf && (
                                    <Badge variant="secondary" className="text-[10px]">
                                      You
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-xs text-[var(--muted)] truncate">
                                  {admin.email}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-4 px-4">
                            <Badge
                              variant={
                                admin.role === AdminRole.SUPER_ADMIN
                                  ? "default"
                                  : "secondary"
                              }
                            >
                              {admin.role}
                            </Badge>
                          </td>

                          <td className="py-4 px-4">
                            <Badge
                              variant={
                                admin.status === AdminStatus.ACTIVE
                                  ? "success"
                                  : "destructive"
                              }
                            >
                              {admin.status}
                            </Badge>
                          </td>

                          <td className="py-4 px-4">
                            {admin.emailVerified ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Verified
                              </span>
                            ) : (
                              <div className="flex items-center gap-2">
                                <Badge variant="warning">Pending</Badge>
                                {admin.status === AdminStatus.ACTIVE && (
                                  <button
                                    type="button"
                                    disabled={resendingId === admin.id}
                                    onClick={() => void handleResendInvite(admin)}
                                    title="Resend verification invite"
                                    className="text-xs font-semibold text-[var(--accent)] hover:underline inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                  >
                                    <Send className="w-3 h-3" />
                                    <span>
                                      {resendingId === admin.id
                                        ? "Sending..."
                                        : "Resend"}
                                    </span>
                                  </button>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="py-4 px-4">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={admin.otpEnabled}
                              aria-label={`Toggle email OTP for ${admin.email}`}
                              disabled={togglingOtpId === admin.id}
                              onClick={() => void handleToggleAdminOtp(admin)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-50 ${
                                admin.otpEnabled
                                  ? "bg-[var(--surface)] border-[var(--accent)]/40 text-[var(--accent)] hover:bg-blue-100"
                                  : "bg-slate-100 border-slate-200 text-slate-600 hover:bg-slate-200"
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  admin.otpEnabled
                                    ? "bg-[var(--accent)]"
                                    : "bg-slate-400"
                                }`}
                              />
                              <span>{admin.otpEnabled ? "OTP On" : "OTP Off"}</span>
                            </button>
                          </td>

                          <td className="py-4 px-4 text-xs text-[var(--muted)]">
                            {admin.createdBy
                              ? admin.createdBy.name || admin.createdBy.email
                              : "System Seed"}
                          </td>

                          <td className="py-4 px-4 text-xs text-[var(--muted)] whitespace-nowrap">
                            {formatDate(admin.lastLoginAt)}
                          </td>

                          <td className="py-4 px-5">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(admin)}
                                title="Edit administrator"
                                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[var(--navy)] hover:bg-[var(--surface)] cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setResetTarget(admin);
                                  setResetMode("send_link");
                                  setResetNewPassword("");
                                  setResetError(null);
                                }}
                                title="Reset password"
                                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[var(--accent)] hover:bg-[var(--surface)] cursor-pointer"
                              >
                                <KeyRound className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                disabled={
                                  isSelf ||
                                  (admin.status === AdminStatus.ACTIVE &&
                                    protectLastSuper)
                                }
                                onClick={() =>
                                  setConfirmAction({
                                    type: "toggle_status",
                                    admin,
                                    nextStatus:
                                      admin.status === AdminStatus.ACTIVE
                                        ? AdminStatus.DISABLED
                                        : AdminStatus.ACTIVE,
                                  })
                                }
                                title={
                                  isSelf
                                    ? "Cannot deactivate your own account"
                                    : admin.status === AdminStatus.ACTIVE &&
                                        protectLastSuper
                                      ? "Cannot deactivate the last active Super Admin"
                                      : admin.status === AdminStatus.ACTIVE
                                        ? "Deactivate account"
                                        : "Activate account"
                                }
                                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[var(--navy)] hover:bg-[var(--surface)] cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                              >
                                {admin.status === AdminStatus.ACTIVE ? (
                                  <UserX className="w-4 h-4 text-amber-700" />
                                ) : (
                                  <UserCheck className="w-4 h-4 text-emerald-700" />
                                )}
                              </button>

                              <button
                                type="button"
                                disabled={isSelf || protectLastSuper}
                                onClick={() =>
                                  setConfirmAction({ type: "delete", admin })
                                }
                                title={
                                  isSelf
                                    ? "Cannot delete your own account"
                                    : protectLastSuper
                                      ? "Cannot delete the last active Super Admin"
                                      : "Delete administrator"
                                }
                                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-red-700 hover:bg-red-50 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile / Tablet Stacked Cards */}
              <div className="lg:hidden divide-y divide-[var(--border)]">
                {filteredAdmins.map((admin) => {
                  const isSelf = admin.id === currentAdminId;
                  const protectLastSuper = isLastActiveSuperAdmin(admin);

                  const handleToggleAdminOtp = async (admin: AdminRecordDTO) => {
    if (togglingOtpId) return;
    setTogglingOtpId(admin.id);
    setBanner(null);
    try {
      const res = await toggleAdminOtp(admin.id, !admin.otpEnabled);
      setAdmins((prev) =>
        prev.map((a) => (a.id === res.admin.id ? res.admin : a))
      );
      setBanner({
        tone: "success",
        text: `Email OTP is now ${res.admin.otpEnabled ? "ON" : "OFF"} for ${res.admin.email}.`,
      });
    } catch (err) {
      setBanner({
        tone: "error",
        text:
          err instanceof Error ? err.message : "Failed to update OTP setting.",
      });
    } finally {
      setTogglingOtpId(null);
    }
  };

  return (
                    <div key={admin.id} className="p-4 sm:p-5 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <AdminAvatar
                            name={admin.name}
                            email={admin.email}
                            src={admin.profileImage}
                            size="md"
                          />
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-[var(--navy)] flex items-center gap-2">
                              <span className="truncate">{admin.name}</span>
                              {isSelf && (
                                <Badge variant="secondary" className="text-[10px]">
                                  You
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-[var(--muted)] truncate">
                              {admin.email}
                            </p>
                          </div>
                        </div>

                        <Badge
                          variant={
                            admin.status === AdminStatus.ACTIVE
                              ? "success"
                              : "destructive"
                          }
                        >
                          {admin.status}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge
                          variant={
                            admin.role === AdminRole.SUPER_ADMIN
                              ? "default"
                              : "secondary"
                          }
                        >
                          {admin.role}
                        </Badge>
                        {admin.emailVerified ? (
                          <Badge variant="success">Verified</Badge>
                        ) : (
                          <Badge variant="warning">Pending Verification</Badge>
                        )}
                        <button
                          type="button"
                          disabled={togglingOtpId === admin.id}
                          onClick={() => void handleToggleAdminOtp(admin)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border cursor-pointer disabled:opacity-50 ${
                            admin.otpEnabled
                              ? "bg-[var(--surface)] border-[var(--accent)]/40 text-[var(--accent)]"
                              : "bg-slate-100 border-slate-200 text-slate-600"
                          }`}
                        >
                          <span>{admin.otpEnabled ? "OTP: On" : "OTP: Off"}</span>
                        </button>
                        <span className="text-[var(--subtle)]">
                          Last login: {formatDate(admin.lastLoginAt)}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border)]">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => openEditModal(admin)}
                          className="gap-1.5"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setResetTarget(admin);
                            setResetMode("send_link");
                            setResetNewPassword("");
                            setResetError(null);
                          }}
                          className="gap-1.5"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>Reset Password</span>
                        </Button>
                        {!admin.emailVerified &&
                          admin.status === AdminStatus.ACTIVE && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={resendingId === admin.id}
                              onClick={() => void handleResendInvite(admin)}
                              className="gap-1.5"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>Resend Invite</span>
                            </Button>
                          )}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={
                            isSelf ||
                            (admin.status === AdminStatus.ACTIVE &&
                              protectLastSuper)
                          }
                          onClick={() =>
                            setConfirmAction({
                              type: "toggle_status",
                              admin,
                              nextStatus:
                                admin.status === AdminStatus.ACTIVE
                                  ? AdminStatus.DISABLED
                                  : AdminStatus.ACTIVE,
                            })
                          }
                        >
                          {admin.status === AdminStatus.ACTIVE
                            ? "Deactivate"
                            : "Activate"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isSelf || protectLastSuper}
                          onClick={() =>
                            setConfirmAction({ type: "delete", admin })
                          }
                          className="text-red-700 border-red-200 hover:bg-red-50"
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ─── ADD ADMINISTRATOR MODAL ──────────────────────────────── */}
      {addOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-admin-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="w-full max-w-lg bg-white border border-[var(--border)] rounded-2xl shadow-2xl p-6 space-y-5 my-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div>
                <h2
                  id="add-admin-title"
                  className="text-lg font-bold text-[var(--navy)]"
                >
                  Add New Administrator
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  An email verification &amp; setup invitation will be sent
                  automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close modal"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {addError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{addError}</span>
              </div>
            )}

            <form onSubmit={handleCreateAdmin} className="space-y-4">
              <div>
                <Label htmlFor="create-admin-name">Full Name</Label>
                <Input
                  id="create-admin-name"
                  required
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  placeholder="Jane Doe"
                />
              </div>

              <div>
                <Label htmlFor="create-admin-email">Email Address</Label>
                <Input
                  id="create-admin-email"
                  type="email"
                  required
                  value={addEmail}
                  onChange={(e) => setAddEmail(e.target.value)}
                  placeholder="jane@krevadigital.com"
                />
              </div>

              <div>
                <Label htmlFor="create-admin-role">Role</Label>
                <select
                  id="create-admin-role"
                  value={addRole}
                  onChange={(e) => {
                    const next = e.target.value as AdminRole;
                    setAddRole(next);
                    if (next !== AdminRole.SUPER_ADMIN) {
                      setAddAuthorizeSuper(false);
                    }
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-[var(--border)] bg-white px-3.5 text-sm text-[var(--navy)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value={AdminRole.ADMIN}>
                    ADMIN (Standard Dashboard Access)
                  </option>
                  <option value={AdminRole.SUPER_ADMIN}>
                    SUPER_ADMIN (Full Access + Admin Management)
                  </option>
                </select>
              </div>

              {addRole === AdminRole.SUPER_ADMIN && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addAuthorizeSuper}
                    onChange={(e) => setAddAuthorizeSuper(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-amber-400 text-[var(--accent)]"
                  />
                  <span className="text-xs text-amber-900 leading-relaxed">
                    <strong>Explicit Authorization Required:</strong> I confirm
                    this administrator should receive unrestricted{" "}
                    <code>SUPER_ADMIN</code> privileges, including creating and
                    managing other administrators.
                  </span>
                </label>
              )}

              <div className="space-y-2.5">
                <Label>Initial Password Method</Label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAddPasswordMode("generate")}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                      addPasswordMode === "generate"
                        ? "border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)]"
                        : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    Generate Temporary Password
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddPasswordMode("manual")}
                    className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                      addPasswordMode === "manual"
                        ? "border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)]"
                        : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-subtle)]"
                    }`}
                  >
                    Set Initial Password
                  </button>
                </div>

                {addPasswordMode === "manual" && (
                  <div className="relative pt-1">
                    <Input
                      type={showAddPassword ? "text" : "password"}
                      required
                      value={addInitialPassword}
                      onChange={(e) => setAddInitialPassword(e.target.value)}
                      placeholder="Min 8 chars, upper, lower, number, symbol"
                      className="pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAddPassword((p) => !p)}
                      aria-label={
                        showAddPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md text-[var(--subtle)] cursor-pointer"
                    >
                      {showAddPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddOpen(false)}
                  disabled={addSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={
                    addSubmitting ||
                    (addRole === AdminRole.SUPER_ADMIN && !addAuthorizeSuper)
                  }
                  className="gap-2"
                >
                  {addSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Creating &amp; Sending Invite...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Create Administrator</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── CREATED ADMIN SUMMARY MODAL ──────────────────────────── */}
      {createdSummary && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-[var(--border)] rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--navy)]">
                  Administrator Account Created
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  {createdSummary.email} ({createdSummary.role})
                </p>
              </div>
            </div>

            {createdSummary.emailSent ? (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 leading-relaxed flex items-start gap-2">
                <Mail className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
                <span>
                  An invitation email with a 24-hour verification &amp; password
                  setup link has been sent to{" "}
                  <strong>{createdSummary.email}</strong>.
                </span>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
                Account was saved, but the invitation email could not be
                delivered ({createdSummary.emailError || "check SMTP settings"}).
                You can resend the invitation once SMTP is configured.
              </div>
            )}

            {createdSummary.temporaryPassword && (
              <div className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--navy)]">
                  One-Time Generated Temporary Password
                </p>
                <div className="flex items-center justify-between gap-2 bg-white border border-[var(--border)] rounded-lg px-3 py-2">
                  <code className="font-mono text-xs font-bold text-[var(--navy)] break-all">
                    {createdSummary.temporaryPassword}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        createdSummary.temporaryPassword || ""
                      );
                      setCopiedTempPw(true);
                    }}
                    className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md text-[var(--accent)] hover:bg-[var(--surface)] cursor-pointer shrink-0"
                  >
                    {copiedTempPw ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-[var(--subtle)]">
                  This password is shown only once and is stored securely hashed
                  in PostgreSQL.
                </p>
              </div>
            )}

            <Button
              type="button"
              variant="primary"
              onClick={() => setCreatedSummary(null)}
              className="w-full"
            >
              Done
            </Button>
          </div>
        </div>
      )}

      {/* ─── EDIT ADMINISTRATOR MODAL ─────────────────────────────── */}
      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-[var(--border)] rounded-2xl shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <h2 className="text-lg font-bold text-[var(--navy)]">
                Edit Administrator
              </h2>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                aria-label="Close modal"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleUpdateAdmin} className="space-y-4">
              <div>
                <Label htmlFor="edit-admin-name">Full Name</Label>
                <Input
                  id="edit-admin-name"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="edit-admin-email">Email Address</Label>
                <Input
                  id="edit-admin-email"
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="edit-admin-role">Role</Label>
                <select
                  id="edit-admin-role"
                  value={editRole}
                  disabled={
                    editTarget.id === currentAdminId ||
                    isLastActiveSuperAdmin(editTarget)
                  }
                  onChange={(e) => {
                    const next = e.target.value as AdminRole;
                    setEditRole(next);
                    if (next !== AdminRole.SUPER_ADMIN) {
                      setEditAuthorizeSuper(false);
                    }
                  }}
                  className="w-full min-h-[44px] rounded-lg border border-[var(--border)] bg-white px-3.5 text-sm text-[var(--navy)] disabled:opacity-60"
                >
                  <option value={AdminRole.ADMIN}>ADMIN</option>
                  <option value={AdminRole.SUPER_ADMIN}>SUPER_ADMIN</option>
                </select>
              </div>

              {editTarget.role !== AdminRole.SUPER_ADMIN &&
                editRole === AdminRole.SUPER_ADMIN && (
                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editAuthorizeSuper}
                      onChange={(e) => setEditAuthorizeSuper(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded border-amber-400 text-[var(--accent)]"
                    />
                    <span className="text-xs text-amber-900 leading-relaxed">
                      I explicitly authorize promoting this account to{" "}
                      <code>SUPER_ADMIN</code>.
                    </span>
                  </label>
                )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditTarget(null)}
                  disabled={editSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={editSubmitting}>
                  {editSubmitting ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── RESET PASSWORD MODAL ─────────────────────────────────── */}
      {resetTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-[var(--border)] rounded-2xl shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
              <div>
                <h2 className="text-lg font-bold text-[var(--navy)]">
                  Reset Administrator Password
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  {resetTarget.name} ({resetTarget.email})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                aria-label="Close modal"
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-700">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{resetError}</span>
              </div>
            )}

            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setResetMode("send_link")}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                    resetMode === "send_link"
                      ? "border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)]"
                      : "border-[var(--border)] text-[var(--muted)]"
                  }`}
                >
                  Send Reset Email Link
                </button>
                <button
                  type="button"
                  onClick={() => setResetMode("set_password")}
                  className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                    resetMode === "set_password"
                      ? "border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)]"
                      : "border-[var(--border)] text-[var(--muted)]"
                  }`}
                >
                  Set Password Directly
                </button>
              </div>

              {resetMode === "send_link" ? (
                <p className="text-xs text-[var(--muted)] leading-relaxed p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)]">
                  Sends a secure 15-minute reset link to{" "}
                  <strong>{resetTarget.email}</strong> via Gmail SMTP. Active
                  sessions will be invalidated once they set their new password.
                </p>
              ) : (
                <div>
                  <Label htmlFor="reset-direct-pw">New Password</Label>
                  <div className="relative">
                    <Input
                      id="reset-direct-pw"
                      type={showResetPw ? "text" : "password"}
                      required
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      placeholder="Min 8 chars, upper, lower, number, symbol"
                      className="pr-11"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPw((p) => !p)}
                      aria-label={showResetPw ? "Hide password" : "Show password"}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-md text-[var(--subtle)] cursor-pointer"
                    >
                      {showResetPw ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-[var(--subtle)] mt-1.5">
                    All active sessions for this user will be revoked
                    immediately.
                  </p>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setResetTarget(null)}
                  disabled={resetSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={resetSubmitting}
                >
                  {resetSubmitting
                    ? "Processing..."
                    : resetMode === "send_link"
                      ? "Send Reset Email"
                      : "Update Password"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── CONFIRMATION DIALOG ──────────────────────────────────── */}
      {confirmAction && (
        <div
          role="alertdialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white border border-[var(--border)] rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  confirmAction.type === "delete" ||
                  confirmAction.nextStatus === AdminStatus.DISABLED
                    ? "bg-red-50 border border-red-200 text-red-700"
                    : "bg-emerald-50 border border-emerald-200 text-emerald-700"
                }`}
              >
                {confirmAction.type === "delete" ? (
                  <ShieldAlert className="w-5 h-5" />
                ) : (
                  <Shield className="w-5 h-5" />
                )}
              </div>
              <div>
                <h2 className="text-base font-bold text-[var(--navy)]">
                  {confirmAction.type === "delete"
                    ? "Delete Administrator Account?"
                    : confirmAction.nextStatus === AdminStatus.DISABLED
                      ? "Deactivate Administrator?"
                      : "Activate Administrator?"}
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  {confirmAction.admin.email}
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
              {confirmAction.type === "delete"
                ? "This will permanently delete the administrator account and revoke all associated sessions. Audit logs remain preserved."
                : confirmAction.nextStatus === AdminStatus.DISABLED
                  ? "This administrator will immediately lose access to all dashboard routes and APIs, and all active sessions will be terminated."
                  : "This administrator will regain permission to sign in to the KREVA admin dashboard."}
            </p>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmAction(null)}
                disabled={confirmSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={confirmSubmitting}
                onClick={handleConfirmAction}
                className={
                  confirmAction.type === "delete" ||
                  confirmAction.nextStatus === AdminStatus.DISABLED
                    ? "bg-red-600 hover:bg-red-700 text-white"
                    : ""
                }
              >
                {confirmSubmitting
                  ? "Processing..."
                  : confirmAction.type === "delete"
                    ? "Delete Permanently"
                    : confirmAction.nextStatus === AdminStatus.DISABLED
                      ? "Deactivate Account"
                      : "Activate Account"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

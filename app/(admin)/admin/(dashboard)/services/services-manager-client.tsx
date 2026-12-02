"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ContentStatus, HireRole } from "@prisma/client";
import {
  createService,
  updateService,
  reorderServices,
  toggleServiceStatus,
  deleteOrArchiveService,
} from "@/actions/services";
import {
  SERVICE_ICON_OPTIONS,
  defaultHireRoleForService,
  getServiceIconComponent,
  resolveHireAction,
} from "@/lib/service-icons";
import { SeoPreview } from "@/components/admin/seo-preview";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Sheet } from "@/components/ui/sheet";
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  CheckCircle2,
  Archive,
  Save,
  X,
  Upload,
  HelpCircle,
  AlertTriangle,
} from "lucide-react";

export interface AdminServiceRow {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  deliverables: string[];
  faqs: { question: string; answer: string }[];
  icon: string | null;
  imageUrl: string | null;
  hireRole: HireRole;
  hireLabel: string | null;
  sortOrder: number;
  status: ContentStatus;
  metaTitle: string | null;
  metaDescription: string | null;
  linkedProjectCount: number;
}

type HireOptionMode = "DESIGNER" | "DEVELOPER" | "CUSTOM" | "NONE";

interface FormState {
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  icon: string;
  imageUrl: string;
  visualType: "icon" | "image";
  deliverables: string[];
  faqs: { question: string; answer: string }[];
  hireMode: HireOptionMode;
  hireCustomRole: HireRole;
  hireLabel: string;
  status: ContentStatus;
  sortOrder: number;
  metaTitle: string;
  metaDescription: string;
}

function slugify(val: string) {
  return val
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildInitialForm(service?: AdminServiceRow | null, nextSort = 1): FormState {
  if (!service) {
    return {
      title: "",
      slug: "",
      shortDescription: "",
      description: "",
      icon: "Layers",
      imageUrl: "",
      visualType: "icon",
      deliverables: [""],
      faqs: [{ question: "", answer: "" }],
      hireMode: "DESIGNER",
      hireCustomRole: HireRole.DESIGNER,
      hireLabel: "",
      status: ContentStatus.PUBLISHED,
      sortOrder: nextSort,
      metaTitle: "",
      metaDescription: "",
    };
  }

  let hireMode: HireOptionMode = "DESIGNER";
  if (service.hireRole === HireRole.NONE) {
    hireMode = "NONE";
  } else if (service.hireLabel && service.hireLabel.trim().length > 0) {
    hireMode = "CUSTOM";
  } else if (service.hireRole === HireRole.DEVELOPER) {
    hireMode = "DEVELOPER";
  }

  return {
    title: service.title,
    slug: service.slug,
    shortDescription: service.shortDescription,
    description: service.description,
    icon: service.icon || "Layers",
    imageUrl: service.imageUrl || "",
    visualType: service.imageUrl ? "image" : "icon",
    deliverables: service.deliverables.length > 0 ? service.deliverables : [""],
    faqs:
      service.faqs.length > 0 ? service.faqs : [{ question: "", answer: "" }],
    hireMode,
    hireCustomRole:
      service.hireRole === HireRole.NONE ? HireRole.DESIGNER : service.hireRole,
    hireLabel: service.hireLabel || "",
    status: service.status,
    sortOrder: service.sortOrder,
    metaTitle: service.metaTitle || "",
    metaDescription: service.metaDescription || "",
  };
}

export function ServicesManagerClient({
  initialServices,
}: {
  initialServices: AdminServiceRow[];
}) {
  const [services, setServices] = useState<AdminServiceRow[]>(initialServices);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingService, setEditingService] = useState<AdminServiceRow | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [form, setForm] = useState<FormState>(() =>
    buildInitialForm(null, initialServices.length + 1)
  );
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Blocked delete modal state
  const [deleteDialogService, setDeleteDialogService] =
    useState<AdminServiceRow | null>(null);
  const [blockedTitles, setBlockedTitles] = useState<string[]>([]);
  const [reassignTargetId, setReassignTargetId] = useState<string>("");
  const [deleting, setDeleting] = useState(false);

  const openCreateModal = () => {
    setEditingService(null);
    setSlugTouched(false);
    setForm(buildInitialForm(null, services.length + 1));
    setErrorMsg(null);
    setEditorOpen(true);
  };

  const openEditModal = (srv: AdminServiceRow) => {
    setEditingService(srv);
    setSlugTouched(true);
    setForm(buildInitialForm(srv));
    setErrorMsg(null);
    setEditorOpen(true);
  };

  const handleTitleChange = (val: string) => {
    setForm((prev) => {
      const autoSlug = !slugTouched ? slugify(val) : prev.slug;
      const defaultRole = defaultHireRoleForService(val, autoSlug);
      const nextHireMode: HireOptionMode =
        !editingService && prev.hireMode !== "CUSTOM" && prev.hireMode !== "NONE"
          ? defaultRole === HireRole.DEVELOPER
            ? "DEVELOPER"
            : "DESIGNER"
          : prev.hireMode;
      return {
        ...prev,
        title: val,
        slug: autoSlug,
        hireMode: nextHireMode,
      };
    });
  };

  const handleUploadServiceImage = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setErrorMsg(null);

    try {
      const sigRes = await fetch("/api/upload", { method: "POST" });
      if (!sigRes.ok) {
        throw new Error("Could not authorize Cloudinary upload. Paste a URL instead.");
      }
      const { signature, timestamp, cloudName, apiKey, folder } =
        (await sigRes.json()) as {
          signature: string;
          timestamp: number;
          cloudName: string;
          apiKey: string;
          folder: string;
        };

      const fd = new FormData();
      fd.append("file", file);
      fd.append("signature", signature);
      fd.append("timestamp", String(timestamp));
      fd.append("api_key", apiKey);
      fd.append("folder", folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        { method: "POST", body: fd }
      );
      if (!uploadRes.ok) {
        throw new Error("Cloudinary image upload failed.");
      }
      const uploaded = (await uploadRes.json()) as { secure_url: string };
      setForm((prev) => ({
        ...prev,
        imageUrl: uploaded.secure_url,
        visualType: "image",
      }));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    let resolvedRole: HireRole = HireRole.DESIGNER;
    let resolvedLabel: string | null = null;
    if (form.hireMode === "NONE") {
      resolvedRole = HireRole.NONE;
    } else if (form.hireMode === "DEVELOPER") {
      resolvedRole = HireRole.DEVELOPER;
    } else if (form.hireMode === "CUSTOM") {
      resolvedRole = form.hireCustomRole;
      resolvedLabel = form.hireLabel.trim() || null;
    }

    const payload = {
      title: form.title.trim(),
      slug: form.slug.trim() || slugify(form.title),
      shortDescription: form.shortDescription.trim(),
      description: form.description.trim(),
      deliverables: form.deliverables.map((d) => d.trim()).filter(Boolean),
      faqs: form.faqs
        .filter((f) => f.question.trim() && f.answer.trim())
        .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() })),
      icon: form.icon,
      imageUrl: form.visualType === "image" && form.imageUrl.trim() ? form.imageUrl.trim() : null,
      hireRole: resolvedRole,
      hireLabel: resolvedLabel,
      sortOrder: form.sortOrder,
      status: form.status,
      metaTitle: form.metaTitle.trim() || null,
      metaDescription: form.metaDescription.trim() || null,
    };

    try {
      if (editingService) {
        const res = await updateService(editingService.id, payload);
        if (res.success && res.service) {
          setServices((prev) =>
            prev.map((item) =>
              item.id === editingService.id
                ? {
                    ...item,
                    ...res.service,
                    deliverables: payload.deliverables,
                    faqs: payload.faqs,
                  }
                : item
            )
          );
          setNotice(
            res.slugChanged
              ? `Updated "${res.service.title}" and saved a 301 redirect from the previous URL.`
              : `Updated "${res.service.title}" everywhere across the site.`
          );
        }
      } else {
        const res = await createService(payload);
        if (res.success && res.service) {
          setServices((prev) => [
            ...prev,
            {
              ...res.service,
              deliverables: payload.deliverables,
              faqs: payload.faqs,
              linkedProjectCount: 0,
            },
          ]);
          setNotice(`Created "${res.service.title}" and published to navigation & services.`);
        }
      }
      setEditorOpen(false);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save service.");
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= services.length) return;

    const reordered = [...services];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    const updated = reordered.map((srv, idx) => ({ ...srv, sortOrder: idx + 1 }));
    setServices(updated);

    try {
      await reorderServices(updated.map((s) => s.id));
      setNotice("Service display order updated everywhere.");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save new order.");
    }
  };

  const handleToggleActive = async (srv: AdminServiceRow) => {
    const nextStatus =
      srv.status === ContentStatus.PUBLISHED
        ? ContentStatus.DRAFT
        : ContentStatus.PUBLISHED;
    try {
      await toggleServiceStatus(srv.id, nextStatus);
      setServices((prev) =>
        prev.map((s) => (s.id === srv.id ? { ...s, status: nextStatus } : s))
      );
      setNotice(
        `"${srv.title}" is now ${nextStatus === ContentStatus.PUBLISHED ? "Active (Published)" : "Hidden (Draft)"}.`
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to update status.");
    }
  };

  const initiateDelete = async (srv: AdminServiceRow) => {
    setBlockedTitles([]);
    const alternatives = services.filter(
      (other) => other.id !== srv.id && other.status !== ContentStatus.ARCHIVED
    );
    setReassignTargetId(alternatives[0]?.id || "");

    if (srv.linkedProjectCount > 0) {
      setDeleteDialogService(srv);
      return;
    }

    if (!confirm(`Permanently delete service "${srv.title}"?`)) return;

    try {
      const res = await deleteOrArchiveService(srv.id, { mode: "delete" });
      if (res.blocked) {
        setBlockedTitles(res.linkedTitles || []);
        setDeleteDialogService(srv);
        return;
      }
      setServices((prev) => prev.filter((item) => item.id !== srv.id));
      setNotice(`Service "${srv.title}" permanently deleted.`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Delete failed.");
    }
  };

  const handleArchiveFromDialog = async () => {
    if (!deleteDialogService) return;
    setDeleting(true);
    try {
      await deleteOrArchiveService(deleteDialogService.id, { mode: "archive" });
      setServices((prev) =>
        prev.map((s) =>
          s.id === deleteDialogService.id
            ? { ...s, status: ContentStatus.ARCHIVED }
            : s
        )
      );
      setNotice(`"${deleteDialogService.title}" archived; linked projects preserved.`);
      setDeleteDialogService(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to archive service.");
    } finally {
      setDeleting(false);
    }
  };

  const handleReassignAndDelete = async () => {
    if (!deleteDialogService || !reassignTargetId) return;
    setDeleting(true);
    try {
      await deleteOrArchiveService(deleteDialogService.id, {
        mode: "reassign_and_delete",
        targetServiceId: reassignTargetId,
      });
      setServices((prev) => prev.filter((s) => s.id !== deleteDialogService.id));
      setNotice(
        `Reassigned linked projects, added a 301 redirect, and deleted "${deleteDialogService.title}".`
      );
      setDeleteDialogService(null);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to reassign & delete.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[var(--muted)]">
          Changes update the navbar dropdown, homepage bento grid, public
          services pages, enquiry form, project tags, and{" "}
          <span className="font-mono">sitemap.xml</span>.
        </p>
        <Button
          type="button"
          variant="primary"
          onClick={openCreateModal}
          className="gap-2 min-h-[44px] w-full sm:w-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Service</span>
        </Button>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center justify-between gap-2 font-medium">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-700 hover:text-emerald-900 p-1"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMsg && !editorOpen && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm">
          {errorMsg}
        </div>
      )}

      {/* Services Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {services.map((service, index) => {
          const IconComponent = getServiceIconComponent(service.icon, index);
          const hireAction = resolveHireAction(service);

          return (
            <Card
              key={service.id}
              className="p-5 flex flex-col justify-between gap-4 hover:border-[var(--accent)] transition-colors"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs font-mono font-semibold text-[var(--subtle)] shrink-0">
                      #{index + 1}
                    </span>
                    <span className="font-mono text-xs text-[var(--subtle)] truncate">
                      /services/{service.slug}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleToggleActive(service)}
                    title="Click to toggle Active / Hidden"
                    className="cursor-pointer shrink-0"
                  >
                    <Badge
                      variant={
                        service.status === ContentStatus.PUBLISHED
                          ? "success"
                          : service.status === ContentStatus.ARCHIVED
                            ? "secondary"
                            : "warning"
                      }
                    >
                      {service.status === ContentStatus.PUBLISHED
                        ? "Active"
                        : service.status === ContentStatus.ARCHIVED
                          ? "Archived"
                          : "Hidden"}
                    </Badge>
                  </button>
                </div>

                <div className="flex items-start gap-3">
                  {service.imageUrl ? (
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-[var(--border)] shrink-0 bg-[var(--surface)]">
                      <Image
                        src={service.imageUrl}
                        alt={service.title}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-[var(--surface)] text-[var(--accent)] flex items-center justify-center shrink-0">
                      <IconComponent className="w-5 h-5" />
                    </div>
                  )}

                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-[var(--navy)] leading-snug">
                      {service.title}
                    </h3>
                    <p className="text-xs text-[var(--muted)] mt-1 line-clamp-2 leading-relaxed">
                      {service.shortDescription}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-md bg-[var(--surface-subtle)] border border-[var(--border)] font-medium text-[var(--navy)]">
                    {hireAction ? `CTA: ${hireAction.label}` : "Hire CTA: Hidden"}
                  </span>
                  <span className="px-2.5 py-1 rounded-md bg-[var(--surface-subtle)] border border-[var(--border)] text-[var(--muted)]">
                    {service.linkedProjectCount} linked project
                    {service.linkedProjectCount === 1 ? "" : "s"}
                  </span>
                </div>

                {service.faqs.length > 0 && (
                  <div className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
                    <HelpCircle className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    <span>
                      {service.deliverables.length} deliverables &bull;{" "}
                      {service.faqs.length} FAQs
                    </span>
                  </div>
                )}
              </div>

              {/* Actions Footer */}
              <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => void handleMove(index, -1)}
                    aria-label={`Move ${service.title} up`}
                    className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-white text-[var(--navy)] disabled:opacity-35 hover:bg-[var(--surface)] cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={index === services.length - 1}
                    onClick={() => void handleMove(index, 1)}
                    aria-label={`Move ${service.title} down`}
                    className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-white text-[var(--navy)] disabled:opacity-35 hover:bg-[var(--surface)] cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/services/${service.slug}`}
                    target="_blank"
                    aria-label={`View public page for ${service.title}`}
                    className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--accent)]"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditModal(service)}
                    className="min-h-[38px] gap-1.5 px-3"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </Button>
                  <button
                    type="button"
                    onClick={() => void initiateDelete(service)}
                    aria-label={`Delete or archive ${service.title}`}
                    className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add / Edit Service Sheet */}
      <Sheet
        open={editorOpen}
        onOpenChange={setEditorOpen}
        title={editingService ? `Edit ${editingService.title}` : "Add New Service"}
        description="Updates apply dynamically across public pages, navbar, enquiry options, and sitemap."
        side="right"
      >
        <form onSubmit={handleSave} className="space-y-6 pb-24 sm:pb-6">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <Label htmlFor="srv-title">Service Name *</Label>
              <Input
                id="srv-title"
                required
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Brand Identity Design"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="srv-slug">URL Slug *</Label>
              <Input
                id="srv-slug"
                required
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((p) => ({ ...p, slug: e.target.value }));
                }}
                placeholder="brand-identity-design"
              />
              {editingService && form.slug !== editingService.slug && (
                <p className="text-[11px] text-amber-700 font-medium">
                  Changing the slug automatically saves a 301 redirect from{" "}
                  <span className="font-mono">/services/{editingService.slug}</span>.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="srv-status">Visibility</Label>
              <select
                id="srv-status"
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    status: e.target.value as ContentStatus,
                  }))
                }
                className="w-full min-h-[44px] px-3 rounded-lg bg-white border border-[var(--border)] text-base sm:text-sm text-[var(--navy)]"
              >
                <option value={ContentStatus.PUBLISHED}>Active (Published)</option>
                <option value={ContentStatus.DRAFT}>Hidden (Draft)</option>
                <option value={ContentStatus.ARCHIVED}>Archived</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="srv-short">Short Description (Cards &amp; Hero) *</Label>
            <Textarea
              id="srv-short"
              required
              rows={2}
              value={form.shortDescription}
              onChange={(e) =>
                setForm((p) => ({ ...p, shortDescription: e.target.value }))
              }
              placeholder="Concise two-line overview for cards and bento tiles..."
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="srv-full">Full Description *</Label>
            <Textarea
              id="srv-full"
              required
              rows={4}
              value={form.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
              placeholder="Detailed overview displayed on the service detail page..."
            />
          </div>

          {/* Visual: Icon Picker vs Image */}
          <div className="space-y-3 pt-4 border-t border-[var(--border)]">
            <Label>Card Visual (Icon or Uploaded Image)</Label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, visualType: "icon" }))}
                className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold border cursor-pointer ${
                  form.visualType === "icon"
                    ? "bg-[var(--navy)] text-white border-[var(--navy)]"
                    : "bg-white text-[var(--navy)] border-[var(--border)]"
                }`}
              >
                Lucide Icon
              </button>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, visualType: "image" }))}
                className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold border cursor-pointer ${
                  form.visualType === "image"
                    ? "bg-[var(--navy)] text-white border-[var(--navy)]"
                    : "bg-white text-[var(--navy)] border-[var(--border)]"
                }`}
              >
                Custom Image
              </button>
            </div>

            {form.visualType === "icon" ? (
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-48 overflow-y-auto p-1">
                {SERVICE_ICON_OPTIONS.map((opt) => {
                  const SelectedIcon = opt.Icon;
                  const active = form.icon === opt.name;
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      title={opt.label}
                      onClick={() => setForm((p) => ({ ...p, icon: opt.name }))}
                      className={`min-h-[44px] rounded-lg border flex flex-col items-center justify-center gap-1 p-1.5 cursor-pointer transition-colors ${
                        active
                          ? "bg-[var(--accent)] text-white border-[var(--accent)]"
                          : "bg-white text-[var(--navy)] border-[var(--border)] hover:bg-[var(--surface)]"
                      }`}
                    >
                      <SelectedIcon className="w-4 h-4" />
                      <span className="text-[10px] truncate max-w-full">
                        {opt.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2.5 p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)]">
                <Input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, imageUrl: e.target.value }))
                  }
                  placeholder="https://res.cloudinary.com/..."
                />
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-white border border-[var(--border)] text-xs font-semibold text-[var(--navy)] cursor-pointer hover:border-[var(--accent)]">
                  <Upload className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>
                    {uploadingImage ? "Uploading..." : "Upload Image via Cloudinary"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleUploadServiceImage}
                    className="sr-only"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Hire Button Setting */}
          <div className="space-y-3 pt-4 border-t border-[var(--border)]">
            <Label>Hover &amp; Mobile &ldquo;Hire&rdquo; Action Button</Label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { value: "DESIGNER", label: "Hire a Designer" },
                  { value: "DEVELOPER", label: "Hire a Developer" },
                  { value: "CUSTOM", label: "Custom Label" },
                  { value: "NONE", label: "None (Hide Button)" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    setForm((p) => ({ ...p, hireMode: opt.value }))
                  }
                  className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold border text-left cursor-pointer ${
                    form.hireMode === opt.value
                      ? "bg-[var(--navy)] text-white border-[var(--navy)]"
                      : "bg-white text-[var(--navy)] border-[var(--border)] hover:border-[var(--accent)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {form.hireMode === "CUSTOM" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="space-y-1">
                  <Label htmlFor="hire-label">Custom Button Text</Label>
                  <Input
                    id="hire-label"
                    value={form.hireLabel}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, hireLabel: e.target.value }))
                    }
                    placeholder="e.g. Book a Brand Audit"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="hire-role-map">Lead Category</Label>
                  <select
                    id="hire-role-map"
                    value={form.hireCustomRole}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        hireCustomRole: e.target.value as HireRole,
                      }))
                    }
                    className="w-full min-h-[44px] px-3 rounded-lg bg-white border border-[var(--border)] text-base sm:text-sm text-[var(--navy)]"
                  >
                    <option value={HireRole.DESIGNER}>Designer Lead</option>
                    <option value={HireRole.DEVELOPER}>Developer Lead</option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Deliverables List */}
          <div className="space-y-3 pt-4 border-t border-[var(--border)]">
            <div className="flex items-center justify-between">
              <Label>Key Deliverables</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setForm((p) => ({ ...p, deliverables: [...p.deliverables, ""] }))
                }
                className="gap-1 min-h-[36px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Item</span>
              </Button>
            </div>
            <div className="space-y-2">
              {form.deliverables.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <Input
                    value={item}
                    onChange={(e) => {
                      const next = [...form.deliverables];
                      next[idx] = e.target.value;
                      setForm((p) => ({ ...p, deliverables: next }));
                    }}
                    placeholder={`Deliverable ${idx + 1}`}
                  />
                  <button
                    type="button"
                    aria-label="Remove deliverable"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        deliverables:
                          p.deliverables.length > 1
                            ? p.deliverables.filter((_, i) => i !== idx)
                            : [""],
                      }))
                    }
                    className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--border)] text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* FAQs */}
          <div className="space-y-3 pt-4 border-t border-[var(--border)]">
            <div className="flex items-center justify-between">
              <Label>Service FAQs (FAQPage Schema)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    faqs: [...p.faqs, { question: "", answer: "" }],
                  }))
                }
                className="gap-1 min-h-[36px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add FAQ</span>
              </Button>
            </div>
            <div className="space-y-3">
              {form.faqs.map((faq, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={faq.question}
                      onChange={(e) => {
                        const next = [...form.faqs];
                        next[idx] = { ...next[idx], question: e.target.value };
                        setForm((p) => ({ ...p, faqs: next }));
                      }}
                      placeholder="Question..."
                    />
                    <button
                      type="button"
                      aria-label="Remove FAQ"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          faqs:
                            p.faqs.length > 1
                              ? p.faqs.filter((_, i) => i !== idx)
                              : [{ question: "", answer: "" }],
                        }))
                      }
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-white text-red-600 cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <Textarea
                    rows={2}
                    value={faq.answer}
                    onChange={(e) => {
                      const next = [...form.faqs];
                      next[idx] = { ...next[idx], answer: e.target.value };
                      setForm((p) => ({ ...p, faqs: next }));
                    }}
                    placeholder="Answer..."
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Sort Order & SEO */}
          <div className="space-y-4 pt-4 border-t border-[var(--border)]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="srv-order">Sort Order</Label>
                <Input
                  id="srv-order"
                  type="number"
                  min={0}
                  value={form.sortOrder}
                  onChange={(e) =>
                    setForm((p) => ({
                      ...p,
                      sortOrder: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="srv-meta-title">Meta Title</Label>
                <Input
                  id="srv-meta-title"
                  value={form.metaTitle}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, metaTitle: e.target.value }))
                  }
                  placeholder={`${form.title || "Service"} | Kreva Digital`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="srv-meta-desc">Meta Description</Label>
              <Textarea
                id="srv-meta-desc"
                rows={2}
                value={form.metaDescription}
                onChange={(e) =>
                  setForm((p) => ({ ...p, metaDescription: e.target.value }))
                }
                placeholder="Search snippet description..."
              />
            </div>

            <SeoPreview
              title={form.metaTitle || form.title || "Service Page"}
              description={form.metaDescription || form.shortDescription || ""}
              slug={`/services/${form.slug || "service-slug"}`}
            />
          </div>

          {/* Sticky Mobile Save Footer */}
          <div className="sticky bottom-0 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-white border-t border-[var(--border)] flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setEditorOpen(false)}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={saving}
              className="min-h-[44px] gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? "Saving..." : "Save Service"}</span>
            </Button>
          </div>
        </form>
      </Sheet>

      {/* Blocked Permanent Delete Modal (Archive or Reassign) */}
      {deleteDialogService && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="blocked-delete-title"
          className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-white border border-[var(--border)] rounded-2xl p-6 shadow-2xl space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3
                  id="blocked-delete-title"
                  className="text-base font-bold text-[var(--navy)]"
                >
                  Cannot Permanently Delete &ldquo;{deleteDialogService.title}&rdquo;
                </h3>
                <p className="text-xs sm:text-sm text-[var(--muted)] mt-1 leading-relaxed">
                  {deleteDialogService.linkedProjectCount} portfolio project(s)
                  currently reference this service. Choose whether to archive it
                  or reassign those projects first.
                </p>
                {blockedTitles.length > 0 && (
                  <p className="text-xs text-[var(--subtle)] mt-1.5">
                    Linked: {blockedTitles.join(", ")}
                  </p>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] space-y-3">
              <Label htmlFor="reassign-target">
                Reassign linked projects to another service &amp; create a 301 redirect:
              </Label>
              <select
                id="reassign-target"
                value={reassignTargetId}
                onChange={(e) => setReassignTargetId(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-lg bg-white border border-[var(--border)] text-base sm:text-sm text-[var(--navy)]"
              >
                {services
                  .filter(
                    (s) =>
                      s.id !== deleteDialogService.id &&
                      s.status !== ContentStatus.ARCHIVED
                  )
                  .map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.title}
                    </option>
                  ))}
              </select>
              <Button
                type="button"
                variant="outline"
                disabled={deleting || !reassignTargetId}
                onClick={() => void handleReassignAndDelete()}
                className="w-full min-h-[44px] gap-2 border-red-200 text-red-700 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" />
                <span>Reassign Projects &amp; Delete Service</span>
              </Button>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-between gap-2.5 pt-2 border-t border-[var(--border)]">
              <Button
                type="button"
                variant="ghost"
                disabled={deleting}
                onClick={() => setDeleteDialogService(null)}
                className="min-h-[44px]"
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={deleting}
                onClick={() => void handleArchiveFromDialog()}
                className="min-h-[44px] gap-2 bg-[var(--navy)] hover:bg-[var(--navy-deep)]"
              >
                <Archive className="w-4 h-4" />
                <span>Archive Instead (Keep Links)</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

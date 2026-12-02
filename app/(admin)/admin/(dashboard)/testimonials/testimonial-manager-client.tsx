"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ContentStatus } from "@prisma/client";
import {
  createTestimonial,
  updateTestimonial,
  toggleTestimonialStatus,
  reorderTestimonials,
  deleteTestimonial,
} from "@/actions/testimonials";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Sheet } from "@/components/ui/sheet";
import {
  Star,
  Trash2,
  CheckCircle2,
  Plus,
  Pencil,
  ArrowUp,
  ArrowDown,
  Upload,
  Save,
  X,
} from "lucide-react";

export interface AdminTestimonialRow {
  id: string;
  clientName: string;
  clientRole: string;
  company: string;
  clientPhoto?: string | null;
  photoAlt?: string | null;
  quote: string;
  rating?: number | null;
  featured?: boolean;
  status?: ContentStatus;
  sortOrder?: number;
}

interface FormState {
  clientName: string;
  clientRole: string;
  company: string;
  clientPhoto: string;
  photoAlt: string;
  quote: string;
  rating: string;
  featured: boolean;
  status: ContentStatus;
  sortOrder: number;
}

function emptyForm(nextSort = 1): FormState {
  return {
    clientName: "",
    clientRole: "",
    company: "",
    clientPhoto: "",
    photoAlt: "",
    quote: "",
    rating: "5",
    featured: true,
    status: ContentStatus.PUBLISHED,
    sortOrder: nextSort,
  };
}

export function TestimonialManagerClient({
  initialTestimonials,
}: {
  initialTestimonials: AdminTestimonialRow[];
}) {
  const [testimonials, setTestimonials] =
    useState<AdminTestimonialRow[]>(initialTestimonials);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<AdminTestimonialRow | null>(null);
  const [form, setForm] = useState<FormState>(() =>
    emptyForm(initialTestimonials.length + 1)
  );
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm(testimonials.length + 1));
    setErrorMsg(null);
    setSheetOpen(true);
  };

  const openEdit = (item: AdminTestimonialRow) => {
    setEditing(item);
    setForm({
      clientName: item.clientName,
      clientRole: item.clientRole,
      company: item.company,
      clientPhoto: item.clientPhoto || "",
      photoAlt: item.photoAlt || `${item.clientName}, ${item.company}`,
      quote: item.quote,
      rating: item.rating === null || item.rating === undefined ? "0" : String(item.rating),
      featured: item.featured ?? false,
      status: item.status ?? ContentStatus.PUBLISHED,
      sortOrder: item.sortOrder ?? 0,
    });
    setErrorMsg(null);
    setSheetOpen(true);
  };

  const handleUploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setErrorMsg(null);

    try {
      const sigRes = await fetch("/api/upload", { method: "POST" });
      if (!sigRes.ok) {
        throw new Error("Could not initialize Cloudinary upload. Paste a URL instead.");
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
      if (!uploadRes.ok) throw new Error("Cloudinary upload failed.");
      const data = (await uploadRes.json()) as { secure_url: string };
      setForm((p) => ({
        ...p,
        clientPhoto: data.secure_url,
        photoAlt: p.photoAlt || `${p.clientName || "Client"} portrait`,
      }));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientName.trim() || !form.quote.trim()) {
      setErrorMsg("Client name and quote are required.");
      return;
    }

    setSaving(true);
    setErrorMsg(null);

    const parsedRating = Number(form.rating);
    const payload = {
      clientName: form.clientName.trim(),
      clientRole: form.clientRole.trim(),
      company: form.company.trim(),
      clientPhoto: form.clientPhoto.trim() || null,
      photoAlt: form.photoAlt.trim() || null,
      quote: form.quote.trim(),
      rating: parsedRating > 0 ? parsedRating : null,
      featured: form.featured,
      status: form.status,
      sortOrder: form.sortOrder,
    };

    try {
      if (editing) {
        const res = await updateTestimonial(editing.id, payload);
        if (res.success && res.testimonial) {
          setTestimonials((prev) =>
            prev.map((item) =>
              item.id === editing.id ? res.testimonial : item
            )
          );
          setNotice(`Updated testimonial from ${res.testimonial.clientName}.`);
        }
      } else {
        const res = await createTestimonial(payload);
        if (res.success && res.testimonial) {
          setTestimonials((prev) => [...prev, res.testimonial]);
          setNotice(`Added testimonial from ${res.testimonial.clientName}.`);
        }
      }
      setSheetOpen(false);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save testimonial.");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (item: AdminTestimonialRow) => {
    const nextStatus =
      item.status === ContentStatus.PUBLISHED
        ? ContentStatus.DRAFT
        : ContentStatus.PUBLISHED;
    try {
      await toggleTestimonialStatus(item.id, nextStatus);
      setTestimonials((prev) =>
        prev.map((t) => (t.id === item.id ? { ...t, status: nextStatus } : t))
      );
      setNotice(
        `Testimonial from ${item.clientName} is now ${
          nextStatus === ContentStatus.PUBLISHED ? "Published" : "Hidden"
        }.`
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to update status.");
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= testimonials.length) return;
    const reordered = [...testimonials];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    const updated = reordered.map((t, idx) => ({ ...t, sortOrder: idx + 1 }));
    setTestimonials(updated);

    try {
      await reorderTestimonials(updated.map((t) => t.id));
      setNotice("Testimonial display order updated.");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to reorder testimonials.");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete testimonial from ${name}?`)) return;
    try {
      await deleteTestimonial(id);
      setTestimonials((prev) => prev.filter((t) => t.id !== id));
      setNotice(`Removed testimonial from ${name}.`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete testimonial.");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[var(--muted)]">
          Published testimonials render in the homepage marquee and emit Schema.org{" "}
          <span className="font-mono">Review</span> structured data.
        </p>
        <Button
          type="button"
          variant="primary"
          onClick={openCreate}
          className="gap-2 min-h-[44px] w-full sm:w-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Testimonial</span>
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
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {testimonials.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm font-semibold text-[var(--navy)]">
            No testimonials found.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {testimonials.map((t, index) => (
            <Card
              key={t.id}
              className="p-5 flex flex-col justify-between gap-4 hover:border-[var(--accent)] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-[var(--subtle)]">
                      #{index + 1}
                    </span>
                    {t.featured && <Badge variant="default">Featured</Badge>}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleTogglePublish(t)}
                    className="cursor-pointer"
                    title="Click to toggle Published / Hidden"
                  >
                    <Badge
                      variant={
                        (t.status ?? ContentStatus.PUBLISHED) ===
                        ContentStatus.PUBLISHED
                          ? "success"
                          : "warning"
                      }
                    >
                      {(t.status ?? ContentStatus.PUBLISHED) ===
                      ContentStatus.PUBLISHED
                        ? "Published"
                        : "Hidden"}
                    </Badge>
                  </button>
                </div>

                {typeof t.rating === "number" && t.rating > 0 && (
                  <div className="flex items-center gap-1 text-[var(--accent)]">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                )}

                <p className="text-sm text-[var(--navy)] leading-relaxed line-clamp-4">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-[var(--border)]">
                <div className="flex items-center gap-3">
                  {t.clientPhoto ? (
                    <div className="relative w-10 h-10 rounded-full overflow-hidden border border-[var(--border)] shrink-0">
                      <Image
                        src={t.clientPhoto}
                        alt={t.photoAlt || t.clientName}
                        fill
                        sizes="40px"
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-[var(--navy)] text-white flex items-center justify-center font-bold text-sm shrink-0">
                      {t.clientName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="font-semibold text-sm text-[var(--navy)] block truncate">
                      {t.clientName}
                    </span>
                    <span className="text-xs text-[var(--muted)] block truncate">
                      {t.clientRole}
                      {t.company ? `, ${t.company}` : ""}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border)]/60">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => void handleMove(index, -1)}
                      aria-label={`Move ${t.clientName} up`}
                      className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-white text-[var(--navy)] disabled:opacity-35 hover:bg-[var(--surface)] cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={index === testimonials.length - 1}
                      onClick={() => void handleMove(index, 1)}
                      aria-label={`Move ${t.clientName} down`}
                      className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-white text-[var(--navy)] disabled:opacity-35 hover:bg-[var(--surface)] cursor-pointer"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(t)}
                      className="min-h-[38px] gap-1.5 px-3"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(t.id, t.clientName)}
                      className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                      aria-label={`Delete testimonial from ${t.clientName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Testimonial Sheet */}
      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title={
          editing
            ? `Edit Quote (${editing.clientName})`
            : "Add Client Testimonial"
        }
        description="Published testimonials appear in the homepage horizontal marquee."
        side="right"
      >
        <form onSubmit={handleSave} className="space-y-4 pb-20 sm:pb-6">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="test-name">Client Name *</Label>
            <Input
              id="test-name"
              required
              value={form.clientName}
              onChange={(e) =>
                setForm((p) => ({ ...p, clientName: e.target.value }))
              }
              placeholder="Sarah Jenkins"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="test-role">Role</Label>
              <Input
                id="test-role"
                value={form.clientRole}
                onChange={(e) =>
                  setForm((p) => ({ ...p, clientRole: e.target.value }))
                }
                placeholder="CEO / Founder"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="test-company">Company</Label>
              <Input
                id="test-company"
                value={form.company}
                onChange={(e) =>
                  setForm((p) => ({ ...p, company: e.target.value }))
                }
                placeholder="Acme Global"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="test-photo">Client Photo URL or Upload (Optional)</Label>
            <Input
              id="test-photo"
              value={form.clientPhoto}
              onChange={(e) =>
                setForm((p) => ({ ...p, clientPhoto: e.target.value }))
              }
              placeholder="https://res.cloudinary.com/..."
            />
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] text-xs font-semibold text-[var(--navy)] cursor-pointer hover:border-[var(--accent)]">
              <Upload className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>
                {uploadingPhoto ? "Uploading..." : "Upload Portrait (Cloudinary)"}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadPhoto}
                className="sr-only"
              />
            </label>
          </div>

          {form.clientPhoto && (
            <div className="space-y-1.5">
              <Label htmlFor="test-photo-alt">Photo Alt Text</Label>
              <Input
                id="test-photo-alt"
                value={form.photoAlt}
                onChange={(e) =>
                  setForm((p) => ({ ...p, photoAlt: e.target.value }))
                }
                placeholder="Portrait of Sarah Jenkins"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="test-quote">Endorsement Quote *</Label>
            <Textarea
              id="test-quote"
              rows={4}
              required
              value={form.quote}
              onChange={(e) => setForm((p) => ({ ...p, quote: e.target.value }))}
              placeholder="Share what the client achieved..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="test-rating">Star Rating</Label>
              <select
                id="test-rating"
                value={form.rating}
                onChange={(e) =>
                  setForm((p) => ({ ...p, rating: e.target.value }))
                }
                className="w-full min-h-[44px] px-3 rounded-lg bg-white border border-[var(--border)] text-base sm:text-sm text-[var(--navy)]"
              >
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
                <option value="0">Hide Stars</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="test-status">Status</Label>
              <select
                id="test-status"
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    status: e.target.value as ContentStatus,
                  }))
                }
                className="w-full min-h-[44px] px-3 rounded-lg bg-white border border-[var(--border)] text-base sm:text-sm text-[var(--navy)]"
              >
                <option value={ContentStatus.PUBLISHED}>Published</option>
                <option value={ContentStatus.DRAFT}>Hidden</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="test-order">Sort Order</Label>
              <Input
                id="test-order"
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
          </div>

          <label className="flex items-center gap-2.5 cursor-pointer text-sm font-medium text-[var(--navy)] min-h-[44px]">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) =>
                setForm((p) => ({ ...p, featured: e.target.checked }))
              }
              className="w-4 h-4 accent-[var(--accent)]"
            />
            <span>Feature in primary highlight list</span>
          </label>

          <div className="sticky bottom-0 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-white border-t border-[var(--border)] flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSheetOpen(false)}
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
              <span>{saving ? "Saving..." : "Save Testimonial"}</span>
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}

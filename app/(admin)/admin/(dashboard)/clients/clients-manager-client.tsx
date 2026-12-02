"use client";

import React, { useState } from "react";
import Image from "next/image";
import { ContentStatus } from "@prisma/client";
import {
  createClient,
  updateClient,
  toggleClientStatus,
  reorderClients,
  deleteClient,
} from "@/actions/clients";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet } from "@/components/ui/sheet";
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Upload,
  Save,
  ExternalLink,
  X,
} from "lucide-react";

export interface AdminClientRow {
  id: string;
  name: string;
  logoUrl: string;
  logoAlt: string | null;
  websiteUrl: string | null;
  location: string | null;
  status: ContentStatus;
  sortOrder: number;
}

interface ClientFormState {
  name: string;
  logoUrl: string;
  logoAlt: string;
  websiteUrl: string;
  location: string;
  status: ContentStatus;
  sortOrder: number;
}

function emptyClientForm(nextOrder = 1): ClientFormState {
  return {
    name: "",
    logoUrl: "",
    logoAlt: "",
    websiteUrl: "",
    location: "",
    status: ContentStatus.PUBLISHED,
    sortOrder: nextOrder,
  };
}

export function ClientsManagerClient({
  initialClients,
}: {
  initialClients: AdminClientRow[];
}) {
  const [clients, setClients] = useState<AdminClientRow[]>(initialClients);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<AdminClientRow | null>(null);
  const [form, setForm] = useState<ClientFormState>(() =>
    emptyClientForm(initialClients.length + 1)
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyClientForm(clients.length + 1));
    setErrorMsg(null);
    setSheetOpen(true);
  };

  const openEdit = (client: AdminClientRow) => {
    setEditing(client);
    setForm({
      name: client.name,
      logoUrl: client.logoUrl,
      logoAlt: client.logoAlt || `${client.name} logo`,
      websiteUrl: client.websiteUrl || "",
      location: client.location || "",
      status: client.status,
      sortOrder: client.sortOrder,
    });
    setErrorMsg(null);
    setSheetOpen(true);
  };

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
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
        logoUrl: data.secure_url,
        logoAlt: p.logoAlt || `${p.name || "Client"} logo`,
      }));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    const payload = {
      name: form.name.trim(),
      logoUrl: form.logoUrl.trim(),
      logoAlt: form.logoAlt.trim() || `${form.name.trim()} logo`,
      websiteUrl: form.websiteUrl.trim() || null,
      location: form.location.trim() || null,
      status: form.status,
      sortOrder: form.sortOrder,
    };

    try {
      if (editing) {
        const res = await updateClient(editing.id, payload);
        if (res.success && res.client) {
          setClients((prev) =>
            prev.map((c) => (c.id === editing.id ? res.client : c))
          );
          setNotice(`Updated client "${res.client.name}".`);
        }
      } else {
        const res = await createClient(payload);
        if (res.success && res.client) {
          setClients((prev) => [...prev, res.client]);
          setNotice(`Added client "${res.client.name}".`);
        }
      }
      setSheetOpen(false);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save client.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (client: AdminClientRow) => {
    const nextStatus =
      client.status === ContentStatus.PUBLISHED
        ? ContentStatus.DRAFT
        : ContentStatus.PUBLISHED;
    try {
      await toggleClientStatus(client.id, nextStatus);
      setClients((prev) =>
        prev.map((c) => (c.id === client.id ? { ...c, status: nextStatus } : c))
      );
      setNotice(
        `"${client.name}" is now ${nextStatus === ContentStatus.PUBLISHED ? "Published" : "Hidden"}.`
      );
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to update status.");
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= clients.length) return;
    const reordered = [...clients];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(target, 0, moved);
    const updated = reordered.map((c, idx) => ({ ...c, sortOrder: idx + 1 }));
    setClients(updated);

    try {
      await reorderClients(updated.map((c) => c.id));
      setNotice("Client marquee order saved.");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to reorder clients.");
    }
  };

  const handleDelete = async (client: AdminClientRow) => {
    if (!confirm(`Delete client "${client.name}"?`)) return;
    try {
      await deleteClient(client.id);
      setClients((prev) => prev.filter((c) => c.id !== client.id));
      setNotice(`Removed "${client.name}".`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete client.");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs sm:text-sm text-[var(--muted)]">
          Published client logos scroll across the homepage Clients marquee.
          Unpublishing all clients hides the section automatically.
        </p>
        <Button
          type="button"
          variant="primary"
          onClick={openCreate}
          className="gap-2 min-h-[44px] w-full sm:w-auto shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Client</span>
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

      {clients.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-sm font-semibold text-[var(--navy)]">
            No clients added yet.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clients.map((client, idx) => (
            <Card
              key={client.id}
              className="p-5 flex flex-col justify-between gap-4 hover:border-[var(--accent)] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
                  <span className="text-xs font-mono text-[var(--subtle)]">
                    #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleToggleStatus(client)}
                    className="cursor-pointer"
                    title="Click to toggle Published / Hidden"
                  >
                    <Badge
                      variant={
                        client.status === ContentStatus.PUBLISHED
                          ? "success"
                          : "warning"
                      }
                    >
                      {client.status === ContentStatus.PUBLISHED
                        ? "Published"
                        : "Hidden"}
                    </Badge>
                  </button>
                </div>

                <div className="flex items-center gap-4">
                  <div className="relative h-12 w-28 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] p-2 shrink-0 overflow-hidden">
                    <Image
                      src={client.logoUrl}
                      alt={client.logoAlt || `${client.name} logo`}
                      fill
                      sizes="112px"
                      className="object-contain p-1.5"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[var(--navy)] truncate">
                      {client.name}
                    </h3>
                    {client.location && (
                      <p className="text-xs text-[var(--muted)] truncate">
                        {client.location}
                      </p>
                    )}
                    {client.websiteUrl && (
                      <a
                        href={client.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:underline mt-0.5"
                      >
                        <span>Website</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMove(idx, -1)}
                    aria-label={`Move ${client.name} up`}
                    className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-white text-[var(--navy)] disabled:opacity-35 hover:bg-[var(--surface)] cursor-pointer"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === clients.length - 1}
                    onClick={() => void handleMove(idx, 1)}
                    aria-label={`Move ${client.name} down`}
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
                    onClick={() => openEdit(client)}
                    className="min-h-[38px] gap-1.5 px-3"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </Button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(client)}
                    aria-label={`Delete ${client.name}`}
                    className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-red-200 text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Client Sheet */}
      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title={editing ? `Edit ${editing.name}` : "Add Client Partner"}
        description="Configure the client logo, accessible alt text, and marquee visibility."
        side="right"
      >
        <form onSubmit={handleSave} className="space-y-5 pb-20 sm:pb-6">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="cli-name">Client Name *</Label>
            <Input
              id="cli-name"
              required
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Aura Haute Joaillerie"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cli-logo-url">Logo Image URL or Upload *</Label>
            <Input
              id="cli-logo-url"
              required
              value={form.logoUrl}
              onChange={(e) =>
                setForm((p) => ({ ...p, logoUrl: e.target.value }))
              }
              placeholder="/brand/clients/aura.svg or https://res.cloudinary.com/..."
            />
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)] text-xs font-semibold text-[var(--navy)] cursor-pointer hover:border-[var(--accent)]">
              <Upload className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span>{uploading ? "Uploading..." : "Upload Logo (Cloudinary)"}</span>
              <input
                type="file"
                accept="image/*,.svg"
                onChange={handleUploadLogo}
                className="sr-only"
              />
            </label>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cli-alt">Logo Alt Text *</Label>
            <Input
              id="cli-alt"
              required
              value={form.logoAlt}
              onChange={(e) =>
                setForm((p) => ({ ...p, logoAlt: e.target.value }))
              }
              placeholder="Client company logo"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="cli-web">Website URL (Optional)</Label>
              <Input
                id="cli-web"
                type="url"
                value={form.websiteUrl}
                onChange={(e) =>
                  setForm((p) => ({ ...p, websiteUrl: e.target.value }))
                }
                placeholder="https://example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cli-loc">Location (Optional)</Label>
              <Input
                id="cli-loc"
                value={form.location}
                onChange={(e) =>
                  setForm((p) => ({ ...p, location: e.target.value }))
                }
                placeholder="London & New York"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="cli-status">Status</Label>
              <select
                id="cli-status"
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
              <Label htmlFor="cli-order">Sort Order</Label>
              <Input
                id="cli-order"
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
              <span>{saving ? "Saving..." : "Save Client"}</span>
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}

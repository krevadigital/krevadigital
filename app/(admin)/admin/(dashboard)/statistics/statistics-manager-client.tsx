"use client";

import React, { useState } from "react";
import {
  createStatistic,
  updateStatistic,
  deleteStatistic,
  toggleStatisticActive,
  reorderStatistics,
} from "@/actions/statistics";
import { formatStatisticValue } from "@/lib/validations/statistic";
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
  BarChart3,
  CheckCircle2,
  Eye,
  EyeOff,
  Save,
} from "lucide-react";

export interface AdminStatisticRow {
  id: string;
  value: number;
  prefix: string | null;
  suffix: string | null;
  label: string;
  displayOrder: number;
  isActive: boolean;
}

interface StatisticFormState {
  value: string;
  prefix: string;
  suffix: string;
  label: string;
  displayOrder: number;
  isActive: boolean;
}

function emptyStatForm(nextOrder = 1): StatisticFormState {
  return {
    value: "",
    prefix: "",
    suffix: "",
    label: "",
    displayOrder: nextOrder,
    isActive: true,
  };
}

export function StatisticsManagerClient({
  initialStatistics,
}: {
  initialStatistics: AdminStatisticRow[];
}) {
  const [statistics, setStatistics] =
    useState<AdminStatisticRow[]>(initialStatistics);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<AdminStatisticRow | null>(null);
  const [form, setForm] = useState<StatisticFormState>(() =>
    emptyStatForm(initialStatistics.length + 1)
  );
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyStatForm(statistics.length + 1));
    setErrorMsg(null);
    setSheetOpen(true);
  };

  const openEdit = (stat: AdminStatisticRow) => {
    setEditing(stat);
    setForm({
      value: String(stat.value),
      prefix: stat.prefix || "",
      suffix: stat.suffix || "",
      label: stat.label,
      displayOrder: stat.displayOrder,
      isActive: stat.isActive,
    });
    setErrorMsg(null);
    setSheetOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setNotice(null);

    const parsedNum = Number(form.value);
    if (form.value.trim() === "" || !Number.isFinite(parsedNum) || parsedNum < 0) {
      setErrorMsg("Please enter a valid non-negative numeric value.");
      return;
    }
    if (form.label.trim().length < 2) {
      setErrorMsg("Label must be at least 2 characters.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        value: parsedNum,
        prefix: form.prefix.trim() || null,
        suffix: form.suffix.trim() || null,
        label: form.label.trim(),
        displayOrder: Number(form.displayOrder) || 0,
        isActive: form.isActive,
      };

      if (editing) {
        const res = await updateStatistic(editing.id, payload);
        if (res.success && res.statistic) {
          setStatistics((prev) =>
            prev
              .map((item) => (item.id === editing.id ? res.statistic : item))
              .sort((a, b) => a.displayOrder - b.displayOrder)
          );
          setNotice(`Updated "${res.statistic.label}".`);
        }
      } else {
        const res = await createStatistic(payload);
        if (res.success && res.statistic) {
          setStatistics((prev) =>
            [...prev, res.statistic].sort(
              (a, b) => a.displayOrder - b.displayOrder
            )
          );
          setNotice(`Added "${res.statistic.label}".`);
        }
      }

      setSheetOpen(false);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to save statistic."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (stat: AdminStatisticRow) => {
    setBusyId(stat.id);
    setErrorMsg(null);
    setNotice(null);

    try {
      const res = await toggleStatisticActive(stat.id, !stat.isActive);
      if (res.success && res.statistic) {
        setStatistics((prev) =>
          prev.map((item) => (item.id === stat.id ? res.statistic : item))
        );
        setNotice(
          `"${res.statistic.label}" is now ${res.statistic.isActive ? "active" : "inactive"}.`
        );
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update status."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= statistics.length) return;

    const updated = [...statistics];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIdx, 0, moved);

    const renumbered = updated.map((item, idx) => ({
      ...item,
      displayOrder: idx + 1,
    }));

    setStatistics(renumbered);
    setErrorMsg(null);
    try {
      await reorderStatistics(renumbered.map((item) => item.id));
      setNotice("Display order updated.");
    } catch (err: unknown) {
      setStatistics(statistics);
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to reorder statistics."
      );
    }
  };

  const handleDelete = async (stat: AdminStatisticRow) => {
    if (
      !confirm(
        `Delete statistic "${stat.label}"? It will be removed from the homepage immediately.`
      )
    ) {
      return;
    }

    setBusyId(stat.id);
    setErrorMsg(null);
    setNotice(null);

    try {
      await deleteStatistic(stat.id);
      setStatistics((prev) => prev.filter((item) => item.id !== stat.id));
      setNotice(`Deleted "${stat.label}".`);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to delete statistic."
      );
    } finally {
      setBusyId(null);
    }
  };

  const activePreview = statistics.filter((s) => s.isActive);

  return (
    <div className="space-y-6">
      {/* Live Dark Navy Preview */}
      <Card className="overflow-hidden border-[var(--border)]">
        <div className="px-4 py-2.5 bg-[var(--surface-subtle)] border-b border-[var(--border)] flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-wider text-[var(--accent)]">
            Homepage Dark Strip Preview ({activePreview.length} active)
          </span>
          <span className="text-[var(--muted)]">
            Displayed in ascending order
          </span>
        </div>
        <div className="bg-[var(--navy)] text-white p-5 sm:p-6">
          {activePreview.length === 0 ? (
            <p className="text-sm text-blue-200/80">
              No active statistics. Enable or add a statistic below to show the
              homepage metrics strip.
            </p>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {activePreview.map((stat, idx) => (
                <div key={stat.id} className="flex flex-col">
                  <span
                    className={`text-2xl sm:text-3xl font-bold tracking-tight ${
                      idx === activePreview.length - 1
                        ? "text-[#60A5FA]"
                        : "text-white"
                    }`}
                  >
                    {formatStatisticValue(stat)}
                  </span>
                  <span className="text-xs sm:text-sm text-blue-200/80 mt-0.5">
                    {stat.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-sm text-[var(--muted)]">
          Showing <strong>{statistics.length}</strong>{" "}
          {statistics.length === 1 ? "statistic" : "statistics"}
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={openCreate}
          className="w-full sm:w-auto gap-2 min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Statistic</span>
        </Button>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && !sheetOpen && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {/* List */}
      {statistics.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <BarChart3 className="w-8 h-8 text-[var(--accent)] mx-auto opacity-75" />
          <h2 className="text-base font-bold text-[var(--navy)]">
            No statistics configured yet
          </h2>
          <p className="text-sm text-[var(--muted)] max-w-md mx-auto">
            Add your first statistic to display real numbers on the homepage.
          </p>
          <div className="pt-1">
            <Button type="button" variant="primary" onClick={openCreate} className="gap-2">
              <Plus className="w-4 h-4" />
              <span>Add Statistic</span>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {statistics.map((stat, idx) => (
            <Card
              key={stat.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center font-mono text-xs font-bold text-[var(--navy)] shrink-0">
                  #{stat.displayOrder}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xl font-bold text-[var(--navy)] tracking-tight">
                      {formatStatisticValue(stat)}
                    </span>
                    <Badge variant={stat.isActive ? "success" : "default"}>
                      {stat.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <p className="text-sm text-[var(--muted)] truncate mt-0.5">
                    {stat.label}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleMove(idx, "up")}
                  disabled={idx === 0 || busyId === stat.id}
                  aria-label={`Move ${stat.label} up`}
                  className="min-w-[40px] min-h-[40px] px-2.5"
                >
                  <ArrowUp className="w-4 h-4" />
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleMove(idx, "down")}
                  disabled={idx === statistics.length - 1 || busyId === stat.id}
                  aria-label={`Move ${stat.label} down`}
                  className="min-w-[40px] min-h-[40px] px-2.5"
                >
                  <ArrowDown className="w-4 h-4" />
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleToggleActive(stat)}
                  disabled={busyId === stat.id}
                  className="min-h-[40px] gap-1.5"
                >
                  {stat.isActive ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Disable</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>Enable</span>
                    </>
                  )}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openEdit(stat)}
                  disabled={busyId === stat.id}
                  className="min-h-[40px] gap-1.5"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(stat)}
                  disabled={busyId === stat.id}
                  aria-label={`Delete ${stat.label}`}
                  className="min-h-[40px] text-red-600 hover:bg-red-50 hover:border-red-200"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Slide-Over Sheet */}
      <Sheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        side="right"
        title={editing ? "Edit Statistic" : "Add Statistic"}
        description="Configure the numeric value, optional prefix/suffix, label, display order, and active state."
      >
        <form onSubmit={handleSave} className="space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm font-medium">
              {errorMsg}
            </div>
          )}

          {/* Live Stat Card Preview inside Sheet */}
          <div className="rounded-xl bg-[var(--navy)] text-white p-4">
            <span className="text-[10px] uppercase tracking-wider text-blue-200/75 block mb-1">
              Preview
            </span>
            <div className="text-2xl font-bold tracking-tight">
              {form.prefix}
              {form.value.trim() === "" ? "0" : form.value}
              {form.suffix}
            </div>
            <div className="text-xs text-blue-200/80 mt-0.5">
              {form.label || "Statistic label"}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="stat-prefix">Prefix (Optional)</Label>
              <Input
                id="stat-prefix"
                value={form.prefix}
                onChange={(e) => setForm({ ...form, prefix: e.target.value })}
                placeholder="e.g. $"
                maxLength={12}
              />
            </div>

            <div>
              <Label htmlFor="stat-value">Numeric Value *</Label>
              <Input
                id="stat-value"
                type="number"
                step="any"
                min="0"
                required
                value={form.value}
                onChange={(e) => setForm({ ...form, value: e.target.value })}
                placeholder="48"
              />
            </div>

            <div>
              <Label htmlFor="stat-suffix">Suffix (Optional)</Label>
              <Input
                id="stat-suffix"
                value={form.suffix}
                onChange={(e) => setForm({ ...form, suffix: e.target.value })}
                placeholder="e.g. +"
                maxLength={12}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="stat-label">Label *</Label>
            <Input
              id="stat-label"
              required
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              placeholder="Projects delivered"
              maxLength={80}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="stat-order">Display Order</Label>
              <Input
                id="stat-order"
                type="number"
                min="0"
                max="9999"
                value={form.displayOrder}
                onChange={(e) =>
                  setForm({
                    ...form,
                    displayOrder: Number(e.target.value) || 0,
                  })
                }
              />
            </div>

            <div className="flex items-end pb-1">
              <label className="inline-flex items-center gap-2.5 min-h-[44px] px-3.5 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] cursor-pointer w-full">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm({ ...form, isActive: e.target.checked })
                  }
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span className="text-sm font-medium text-[var(--navy)]">
                  Active on homepage
                </span>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--border)] flex flex-col-reverse sm:flex-row justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSheetOpen(false)}
              disabled={saving}
              className="w-full sm:w-auto min-h-[44px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={saving}
              className="w-full sm:w-auto min-h-[44px] gap-2"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? "Saving..." : editing ? "Save Changes" : "Create Statistic"}</span>
            </Button>
          </div>
        </form>
      </Sheet>
    </div>
  );
}

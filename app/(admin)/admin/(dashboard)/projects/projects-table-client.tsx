"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { deleteProject, toggleProjectFeatured } from "@/actions/projects";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import {
  Star,
  Trash2,
  Edit3,
  ExternalLink,
  Search,
  CheckCircle2,
  SlidersHorizontal,
} from "lucide-react";

export interface AdminProjectRow {
  id: string;
  title: string;
  slug: string;
  clientName: string;
  year: string;
  featured: boolean;
  status: string;
  coverImage?: string;
  images?: { url: string; isCover?: boolean }[];
  categories?: { category?: { name: string }; name?: string }[];
}

export function ProjectsTableClient({
  initialProjects,
}: {
  initialProjects: AdminProjectRow[];
}) {
  const [projects, setProjects] = useState<AdminProjectRow[]>(initialProjects);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const filtered = projects.filter((p) => {
    const q = query.toLowerCase();
    const matchesQuery =
      p.title.toLowerCase().includes(q) ||
      p.clientName.toLowerCase().includes(q);
    const matchesStatus =
      statusFilter === "ALL" || p.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  const handleToggleFeatured = async (id: string, current: boolean) => {
    try {
      const res = await toggleProjectFeatured(id, current);
      setProjects(
        projects.map((p) => (p.id === id ? { ...p, featured: res.featured } : p))
      );
      setNotification("Project featured status updated.");
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to update featured state");
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to permanently delete "${title}"?`)) return;

    try {
      await deleteProject(id);
      setProjects(projects.filter((p) => p.id !== id));
      setNotification(`Project "${title}" deleted.`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete project");
    }
  };

  return (
    <div className="space-y-4">
      {notification && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Search & Filter Bar */}
      <Card className="p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[var(--subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects or clients..."
              className="pl-9"
            />
          </div>

          {/* Mobile Filters Sheet Trigger (< 768px) */}
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={() => setFilterSheetOpen(true)}
            className="md:hidden gap-1.5 shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filters</span>
          </Button>
        </div>

        {/* Desktop Filter Pills (>= 768px) */}
        <div className="hidden md:flex items-center gap-2">
          {["ALL", "PUBLISHED", "DRAFT"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === st
                  ? "bg-[var(--navy)] text-white"
                  : "bg-[var(--surface-subtle)] text-[var(--muted)] hover:text-[var(--navy)] border border-[var(--border)]"
              }`}
            >
              {st}
            </button>
          ))}
          <span className="text-xs text-[var(--subtle)] ml-2">
            {filtered.length} / {projects.length}
          </span>
        </div>
      </Card>

      {/* Mobile Filters Bottom Sheet */}
      <Sheet
        open={filterSheetOpen}
        onOpenChange={setFilterSheetOpen}
        title="Filter Projects"
        side="bottom"
      >
        <div className="space-y-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block">
            Status
          </span>
          <div className="grid grid-cols-3 gap-2">
            {["ALL", "PUBLISHED", "DRAFT"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setFilterSheetOpen(false);
                }}
                className={`min-h-[44px] px-3 rounded-lg text-xs font-semibold border ${
                  statusFilter === st
                    ? "bg-[var(--navy)] text-white border-[var(--navy)]"
                    : "bg-white text-[var(--navy)] border-[var(--border)]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </Sheet>

      {/* Desktop Data Table (>= 768px) */}
      <Card className="hidden md:block overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--subtle)] text-xs uppercase tracking-wider bg-[var(--surface-subtle)]">
                <th className="p-4 font-semibold">Project</th>
                <th className="p-4 font-semibold">Client</th>
                <th className="p-4 font-semibold">Categories</th>
                <th className="p-4 font-semibold text-center">Featured</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((proj) => {
                const coverImg =
                  proj.images?.find((img) => img.isCover)?.url ||
                  proj.images?.[0]?.url ||
                  proj.coverImage;

                return (
                  <tr
                    key={proj.id}
                    className="hover:bg-[var(--surface-subtle)]/70 transition-colors"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        {coverImg ? (
                          <div className="relative w-12 h-9 rounded-md bg-[var(--surface)] shrink-0 border border-[var(--border)] overflow-hidden">
                            <Image
                              src={coverImg}
                              alt={proj.title}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-12 h-9 rounded-md bg-[var(--surface)] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <Link
                            href={`/admin/projects/${proj.id}`}
                            className="font-semibold text-[var(--navy)] hover:text-[var(--accent)] hover:underline block truncate max-w-xs"
                          >
                            {proj.title}
                          </Link>
                          <span className="text-xs text-[var(--subtle)] block font-mono truncate max-w-xs">
                            /portfolio/{proj.slug}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td className="p-4">
                      <span className="text-[var(--navy)] font-medium block">
                        {proj.clientName}
                      </span>
                      <span className="text-xs text-[var(--subtle)]">
                        {proj.year}
                      </span>
                    </td>

                    <td className="p-4">
                      <div className="flex flex-wrap gap-1.5 max-w-xs">
                        {proj.categories?.map((c, i) => (
                          <Badge key={i} variant="secondary">
                            {c.category?.name || c.name}
                          </Badge>
                        ))}
                      </div>
                    </td>

                    <td className="p-4 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(proj.id, proj.featured)}
                        title={
                          proj.featured
                            ? "Featured on Home"
                            : "Click to feature on Home"
                        }
                        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-[var(--accent)] hover:bg-[var(--surface)] transition-colors cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            proj.featured ? "fill-current" : "text-[var(--subtle)]"
                          }`}
                        />
                      </button>
                    </td>

                    <td className="p-4">
                      <Badge
                        variant={proj.status === "PUBLISHED" ? "success" : "warning"}
                      >
                        {proj.status || "DRAFT"}
                      </Badge>
                    </td>

                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/portfolio/${proj.slug}`}
                          target="_blank"
                          className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--navy)] hover:bg-[var(--surface)]"
                          title="View live case study"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/admin/projects/${proj.id}`}
                          className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-[var(--navy)] hover:bg-[var(--surface)]"
                          title="Edit project"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(proj.id, proj.title)}
                          className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-red-700 hover:bg-red-50 cursor-pointer"
                          title="Delete project"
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
      </Card>

      {/* Mobile Stacked Cards (< 768px) */}
      <div className="md:hidden space-y-3">
        {filtered.map((proj) => {
          const coverImg =
            proj.images?.find((img) => img.isCover)?.url ||
            proj.images?.[0]?.url ||
            proj.coverImage;

          return (
            <Card key={proj.id} className="p-4 space-y-3.5">
              <div className="flex items-start gap-3">
                {coverImg ? (
                  <div className="relative w-16 h-12 rounded-lg bg-[var(--surface)] shrink-0 border border-[var(--border)] overflow-hidden">
                    <Image
                      src={coverImg}
                      alt={proj.title}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-16 h-12 rounded-lg bg-[var(--surface)] shrink-0" />
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/admin/projects/${proj.id}`}
                      className="font-bold text-sm text-[var(--navy)] leading-snug line-clamp-1"
                    >
                      {proj.title}
                    </Link>
                    <Badge
                      variant={proj.status === "PUBLISHED" ? "success" : "warning"}
                    >
                      {proj.status || "DRAFT"}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    {proj.clientName} &bull; {proj.year}
                  </p>
                </div>
              </div>

              {proj.categories && proj.categories.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {proj.categories.map((c, i) => (
                    <Badge key={i} variant="secondary">
                      {c.category?.name || c.name}
                    </Badge>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleFeatured(proj.id, proj.featured)}
                  className="min-h-[44px] px-3 rounded-lg border border-[var(--border)] inline-flex items-center gap-1.5 text-xs font-medium text-[var(--navy)]"
                >
                  <Star
                    className={`w-4 h-4 ${
                      proj.featured
                        ? "fill-current text-[var(--accent)]"
                        : "text-[var(--subtle)]"
                    }`}
                  />
                  <span>{proj.featured ? "Featured" : "Feature"}</span>
                </button>

                <div className="flex items-center gap-1">
                  <Link
                    href={`/portfolio/${proj.slug}`}
                    target="_blank"
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)]"
                    aria-label="View live case study"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                  <Link
                    href={`/admin/projects/${proj.id}`}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--navy)]"
                    aria-label="Edit project"
                  >
                    <Edit3 className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(proj.id, proj.title)}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-red-200 text-red-700 bg-red-50/50"
                    aria-label="Delete project"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

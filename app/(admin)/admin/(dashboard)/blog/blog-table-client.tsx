"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { deletePost } from "@/actions/posts";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Sheet } from "@/components/ui/sheet";
import {
  Trash2,
  Edit3,
  ExternalLink,
  Search,
  CheckCircle2,
  SlidersHorizontal,
} from "lucide-react";

export interface AdminPostTag {
  tag?: { name: string; slug?: string };
  name?: string;
}

export interface AdminPostRow {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  coverImage?: string | null;
  authorName?: string | null;
  authorRole?: string | null;
  status: string;
  publishedAt?: string | Date | null;
  tags?: Array<AdminPostTag | string>;
}

export function BlogTableClient({
  initialPosts,
}: {
  initialPosts: AdminPostRow[];
}) {
  const [posts, setPosts] = useState<AdminPostRow[]>(initialPosts);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  const filtered = posts.filter((p) => {
    const q = query.toLowerCase();
    const matchesQuery =
      p.title.toLowerCase().includes(q) ||
      (p.excerpt && p.excerpt.toLowerCase().includes(q)) ||
      (p.authorName && p.authorName.toLowerCase().includes(q));

    const matchesStatus =
      statusFilter === "ALL" || p.status === statusFilter;

    return matchesQuery && matchesStatus;
  });

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to permanently delete article "${title}"?`))
      return;

    try {
      await deletePost(id);
      setPosts(posts.filter((p) => p.id !== id));
      setNotification(`Article "${title}" deleted.`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete article");
    }
  };

  const getTagNames = (tags?: Array<AdminPostTag | string>): string[] => {
    if (!tags) return [];
    return tags.map((t) =>
      typeof t === "string" ? t : t.tag?.name || t.name || ""
    ).filter(Boolean);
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
      <Card className="p-3.5 sm:p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[var(--subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search articles, excerpts, authors..."
              className="pl-9"
            />
          </div>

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
            {filtered.length} / {posts.length}
          </span>
        </div>
      </Card>

      {/* Mobile Filters Bottom Sheet */}
      <Sheet
        open={filterSheetOpen}
        onOpenChange={setFilterSheetOpen}
        title="Filter Articles"
        side="bottom"
      >
        <div className="space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] block">
            Publishing Status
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
                <th className="p-4 font-semibold">Article</th>
                <th className="p-4 font-semibold">Author</th>
                <th className="p-4 font-semibold">Tags</th>
                <th className="p-4 font-semibold text-center">Status</th>
                <th className="p-4 font-semibold">Published</th>
                <th className="p-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[var(--subtle)]">
                    No articles found matching your criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((post) => {
                  const cover =
                    post.coverImage ||
                    "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=400&q=80";
                  const tagsList = getTagNames(post.tags);

                  return (
                    <tr
                      key={post.id}
                      className="hover:bg-[var(--surface-subtle)]/70 transition-colors"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="relative w-14 h-10 rounded-md bg-[var(--surface)] overflow-hidden shrink-0 border border-[var(--border)]">
                            <Image
                              src={cover}
                              alt={post.title}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 max-w-xs sm:max-w-md">
                            <Link
                              href={`/admin/blog/${post.id}`}
                              className="font-semibold text-[var(--navy)] hover:text-[var(--accent)] hover:underline line-clamp-1 block"
                            >
                              {post.title}
                            </Link>
                            <span className="text-xs text-[var(--subtle)] font-mono line-clamp-1 block">
                              /{post.slug}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="p-4 whitespace-nowrap">
                        <div className="font-medium text-[var(--navy)]">
                          {post.authorName || "Editorial Team"}
                        </div>
                        <div className="text-xs text-[var(--subtle)]">
                          {post.authorRole || "Director"}
                        </div>
                      </td>

                      <td className="p-4">
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {tagsList.length > 0 ? (
                            tagsList.map((tag) => (
                              <Badge key={tag} variant="secondary">
                                {tag}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-[var(--subtle)]">&mdash;</span>
                          )}
                        </div>
                      </td>

                      <td className="p-4 text-center">
                        <Badge
                          variant={post.status === "PUBLISHED" ? "success" : "warning"}
                        >
                          {post.status}
                        </Badge>
                      </td>

                      <td className="p-4 text-[var(--muted)] whitespace-nowrap text-xs">
                        {post.publishedAt
                          ? new Date(post.publishedAt).toLocaleDateString("en-US", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "Draft"}
                      </td>

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {post.status === "PUBLISHED" && (
                            <Link
                              href={`/blog/${post.slug}`}
                              target="_blank"
                              title="View live post"
                              className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--navy)] hover:bg-[var(--surface)]"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Link>
                          )}
                          <Link
                            href={`/admin/blog/${post.id}`}
                            title="Edit post"
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-[var(--navy)] hover:bg-[var(--surface)]"
                          >
                            <Edit3 className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(post.id, post.title)}
                            title="Delete post"
                            className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Mobile Stacked Cards (< 768px) */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <Card className="p-8 text-center text-sm text-[var(--muted)]">
            No articles found matching your criteria.
          </Card>
        ) : (
          filtered.map((post) => {
            const cover =
              post.coverImage ||
              "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=400&q=80";
            const tagsList = getTagNames(post.tags);

            return (
              <Card key={post.id} className="p-4 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="relative w-16 h-12 rounded-lg bg-[var(--surface)] overflow-hidden shrink-0 border border-[var(--border)]">
                    <Image
                      src={cover}
                      alt={post.title}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/admin/blog/${post.id}`}
                        className="font-bold text-sm text-[var(--navy)] leading-snug line-clamp-2"
                      >
                        {post.title}
                      </Link>
                      <Badge
                        variant={post.status === "PUBLISHED" ? "success" : "warning"}
                      >
                        {post.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--muted)] mt-1">
                      {post.authorName || "Editorial Team"}
                    </p>
                  </div>
                </div>

                {tagsList.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {tagsList.map((tag) => (
                      <Badge key={tag} variant="secondary">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                  <span className="text-xs text-[var(--subtle)]">
                    {post.publishedAt
                      ? new Date(post.publishedAt).toLocaleDateString("en-US", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })
                      : "Draft"}
                  </span>

                  <div className="flex items-center gap-1">
                    {post.status === "PUBLISHED" && (
                      <Link
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--muted)]"
                        aria-label="View live post"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    )}
                    <Link
                      href={`/admin/blog/${post.id}`}
                      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-[var(--border)] text-[var(--navy)]"
                      aria-label="Edit post"
                    >
                      <Edit3 className="w-4 h-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleDelete(post.id, post.title)}
                      className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-red-200 text-red-700 bg-red-50/50"
                      aria-label="Delete post"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}

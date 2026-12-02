"use client";

import React, { useState } from "react";
import { createCategory, deleteCategory } from "@/actions/categories";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Trash2, AlertCircle, CheckCircle2 } from "lucide-react";

export interface AdminCategoryItem {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  sortOrder: number;
  _count?: {
    projects: number;
  };
}

export function CategoryManagerClient({
  initialCategories,
}: {
  initialCategories: AdminCategoryItem[];
}) {
  const [categories, setCategories] = useState<AdminCategoryItem[]>(initialCategories);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleNameChange = (val: string) => {
    setName(val);
    setSlug(
      val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "")
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await createCategory({
        name,
        slug,
        description,
        sortOrder: categories.length + 1,
      });

      if (res.success && res.category) {
        setCategories([...categories, { ...res.category, _count: { projects: 0 } }]);
        setName("");
        setSlug("");
        setDescription("");
        setSuccessMsg(`Category "${res.category.name}" created successfully.`);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to create category");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, catName: string) => {
    if (!confirm(`Are you sure you want to delete category "${catName}"?`)) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      await deleteCategory(id);
      setCategories(categories.filter((c) => c.id !== id));
      setSuccessMsg(`Category "${catName}" deleted.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Could not delete category.");
    }
  };

  return (
    <div className="space-y-6">
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Categories List */}
        <Card className="lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between border-b border-[var(--border)]">
            <CardTitle>Active Categories ({categories.length})</CardTitle>
            <span className="text-xs text-[var(--subtle)] hidden sm:inline">
              Synced to portfolio filters
            </span>
          </CardHeader>

          <CardContent className="p-4 sm:p-6">
            {/* Desktop Table (>= 768px) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--subtle)] text-xs uppercase tracking-wider">
                    <th className="pb-3 font-semibold">Name</th>
                    <th className="pb-3 font-semibold">Slug</th>
                    <th className="pb-3 font-semibold">Projects</th>
                    <th className="pb-3 font-semibold">Order</th>
                    <th className="pb-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-[var(--surface-subtle)]">
                      <td className="py-3 font-semibold text-[var(--navy)]">
                        {cat.name}
                      </td>
                      <td className="py-3 font-mono text-xs text-[var(--muted)]">
                        /category/{cat.slug}
                      </td>
                      <td className="py-3">
                        <Badge variant="secondary">
                          {cat._count?.projects ?? 0} Linked
                        </Badge>
                      </td>
                      <td className="py-3 text-[var(--muted)]">{cat.sortOrder}</td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(cat.id, cat.name)}
                          className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards (< 768px) */}
            <div className="md:hidden space-y-3">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="p-4 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-[var(--navy)] truncate">
                        {cat.name}
                      </span>
                      <Badge variant="secondary">
                        {cat._count?.projects ?? 0} linked
                      </Badge>
                    </div>
                    <span className="text-xs font-mono text-[var(--muted)] block truncate">
                      /category/{cat.slug}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(cat.id, cat.name)}
                    className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-red-200 text-red-700 bg-white shrink-0"
                    aria-label={`Delete ${cat.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Create Category Form */}
        <Card className="lg:col-span-4">
          <CardHeader className="border-b border-[var(--border)]">
            <CardTitle>+ New Category</CardTitle>
          </CardHeader>

          <CardContent className="p-5">
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <Label htmlFor="cat-name">Category Name *</Label>
                <Input
                  id="cat-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Social Media Design"
                />
              </div>

              <div>
                <Label htmlFor="cat-slug">URL Slug *</Label>
                <Input
                  id="cat-slug"
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="social-media-design"
                  className="font-mono"
                />
              </div>

              <div>
                <Label htmlFor="cat-desc">Short Description</Label>
                <Textarea
                  id="cat-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Shown on /portfolio/category/[slug]..."
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="default"
                disabled={isSubmitting || !name}
                className="w-full"
              >
                {isSubmitting ? "Creating..." : "Save Category"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createProject, updateProject, ProjectFormData } from "@/actions/projects";
import { createCategory } from "@/actions/categories";
import { SITE_CONFIG } from "@/lib/site-config";
import { ImageUpload, UploadedImage } from "@/components/admin/image-upload";
import { SeoPreview } from "@/components/admin/seo-preview";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ContentStatus } from "@prisma/client";
import { ArrowLeft, Save, AlertCircle, Search, X, Check, Plus } from "lucide-react";

interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface ProjectServiceOption {
  id: string;
  title: string;
  slug: string;
  status?: ContentStatus;
}

export interface InitialProjectData {
  id?: string;
  title?: string;
  slug?: string;
  clientName?: string;
  year?: string;
  shortDescription?: string;
  description?: string | null;
  challenge?: string | null;
  solution?: string | null;
  result?: string | null;
  servicesProvided?: string[];
  services?: Array<{
    serviceId?: string;
    service?: { id: string; title: string; slug: string };
    id?: string;
  }>;
  projectUrl?: string | null;
  featured?: boolean;
  sortOrder?: number;
  status?: ContentStatus;
  coverImage?: string;
  metaTitle?: string | null;
  metaDescription?: string | null;
  categories?: Array<{ categoryId?: string; category?: { id: string }; id?: string }>;
  images?: Array<{ url: string; alt?: string | null; isCover?: boolean; sortOrder?: number }>;
}

interface ProjectFormProps {
  initialProject?: InitialProjectData;
  categories: Category[];
  services: ProjectServiceOption[];
}

export function ProjectForm({
  initialProject,
  categories: initialCategories,
  services,
}: ProjectFormProps) {
  const router = useRouter();
  const isEditing = Boolean(initialProject);

  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);

  const [title, setTitle] = useState(initialProject?.title || "");
  const [slug, setSlug] = useState(initialProject?.slug || "");
  const [clientName, setClientName] = useState(initialProject?.clientName || "");
  const [year, setYear] = useState(initialProject?.year || "2026");
  const [shortDescription, setShortDescription] = useState(
    initialProject?.shortDescription || ""
  );
  const [description] = useState(initialProject?.description || "");
  const [challenge, setChallenge] = useState(initialProject?.challenge || "");
  const [solution, setSolution] = useState(initialProject?.solution || "");
  const [result, setResult] = useState(initialProject?.result || "");
  const [serviceSearch, setServiceSearch] = useState("");
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(() => {
    const relationIds =
      initialProject?.services
        ?.map((s) => s.serviceId || s.service?.id || s.id || "")
        .filter(Boolean) || [];
    if (relationIds.length > 0) return Array.from(new Set(relationIds));

    if (initialProject?.servicesProvided?.length) {
      const matched = services
        .filter((srv) =>
          initialProject.servicesProvided?.some(
            (label) =>
              label.toLowerCase() === srv.title.toLowerCase() ||
              srv.title.toLowerCase().includes(label.toLowerCase())
          )
        )
        .map((srv) => srv.id);
      if (matched.length > 0) return matched;
    }
    return [];
  });
  const [projectUrl, setProjectUrl] = useState(initialProject?.projectUrl || "");
  const [featured, setFeatured] = useState(initialProject?.featured || false);
  const [sortOrder, setSortOrder] = useState(initialProject?.sortOrder || 1);
  const [status, setStatus] = useState<ContentStatus>(
    initialProject?.status || ContentStatus.PUBLISHED
  );

  const initialCategoryIds =
    initialProject?.categories
      ?.map((c) => c.categoryId || c.category?.id || c.id || "")
      .filter(Boolean) || [];
  const [selectedCategoryIds, setSelectedCategoryIds] =
    useState<string[]>(initialCategoryIds);

  const initialImages: UploadedImage[] = initialProject?.images?.map((img, idx) => ({
    url: img.url,
    alt: img.alt || title || "Project image",
    isCover: img.isCover ?? idx === 0,
    sortOrder: img.sortOrder ?? idx,
  })) || [
    {
      url:
        initialProject?.coverImage ||
        "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1600&q=80",
      alt: "Primary project showcase",
      isCover: true,
      sortOrder: 0,
    },
  ];
  const [images, setImages] = useState<UploadedImage[]>(initialImages);

  const [metaTitle, setMetaTitle] = useState(
    initialProject?.metaTitle || `${title} Case Study`
  );
  const [metaDescription, setMetaDescription] = useState(
    initialProject?.metaDescription || shortDescription
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEditing || !slug) {
      const generatedSlug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      setSlug(generatedSlug);
      setMetaTitle(`${val} Case Study`);
    }
  };

  const toggleCategory = (catId: string) => {
    if (selectedCategoryIds.includes(catId)) {
      setSelectedCategoryIds(selectedCategoryIds.filter((id) => id !== catId));
    } else {
      setSelectedCategoryIds([...selectedCategoryIds, catId]);
    }
  };

  const toggleService = (srvId: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(srvId) ? prev.filter((id) => id !== srvId) : [...prev, srvId]
    );
  };

  const handleQuickCreateCategory = async () => {
    const cleanName = newCategoryName.trim();
    if (!cleanName) return;
    setCreatingCategory(true);
    setErrorMsg(null);
    try {
      const catSlug = cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
      const res = await createCategory({
        name: cleanName,
        slug: catSlug,
      });
      if (res.success && res.category) {
        setCategories((prev) => [...prev, res.category]);
        setSelectedCategoryIds((prev) =>
          Array.from(new Set([...prev, res.category.id]))
        );
        setNewCategoryName("");
        setAddingCategory(false);
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to create category."
      );
    } finally {
      setCreatingCategory(false);
    }
  };

  const filteredServices = services.filter((srv) => {
    const q = serviceSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      srv.title.toLowerCase().includes(q) || srv.slug.toLowerCase().includes(q)
    );
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !clientName) {
      setErrorMsg("Title and client name are required.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const servicesProvided = services
      .filter((s) => selectedServiceIds.includes(s.id))
      .map((s) => s.title);

    const payload: ProjectFormData = {
      title,
      slug,
      clientName,
      year,
      shortDescription,
      description,
      challenge,
      solution,
      result,
      serviceIds: selectedServiceIds,
      servicesProvided,
      projectUrl,
      featured,
      sortOrder: Number(sortOrder),
      status,
      categoryIds: selectedCategoryIds,
      images,
      metaTitle,
      metaDescription,
    };

    try {
      if (isEditing && initialProject?.id) {
        await updateProject(initialProject.id, payload);
      } else {
        await createProject(payload);
      }
      router.push("/admin/projects");
      router.refresh();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save project.");
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-20 md:pb-8">
      {/* Top Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
        <Link
          href="/admin/projects"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--muted)] hover:text-[var(--navy)] min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Projects</span>
        </Link>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ContentStatus)}
            aria-label="Project publishing status"
            className="min-h-[44px] px-3 rounded-lg bg-white border border-[var(--border)] text-xs sm:text-sm font-semibold text-[var(--navy)]"
          >
            <option value="DRAFT">Status: DRAFT</option>
            <option value="PUBLISHED">Status: PUBLISHED</option>
            <option value="ARCHIVED">Status: ARCHIVED</option>
          </select>

          <Button
            type="submit"
            variant="primary"
            size="default"
            disabled={isSubmitting}
            className="hidden md:inline-flex gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{isSubmitting ? "Saving..." : "Save Project"}</span>
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Section 1: Core Details (1 col mobile, 2 cols desktop) */}
      <Card>
        <CardHeader className="border-b border-[var(--border)]">
          <CardTitle>Project Details</CardTitle>
        </CardHeader>

        <CardContent className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label htmlFor="proj-title">Project Title *</Label>
            <Input
              id="proj-title"
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Aura Brand Flagship"
            />
          </div>

          <div>
            <Label htmlFor="proj-slug">URL Slug *</Label>
            <Input
              id="proj-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="aura-brand-flagship"
              className="font-mono"
            />
          </div>

          <div>
            <Label htmlFor="proj-client">Client Name *</Label>
            <Input
              id="proj-client"
              type="text"
              required
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              placeholder="Acme Corp"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="proj-year">Year</Label>
              <Input
                id="proj-year"
                type="text"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2026"
              />
            </div>

            <div>
              <Label htmlFor="proj-order">Sort Order</Label>
              <Input
                id="proj-order"
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <Label>Categories (Portfolio Filters)</Label>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const isSelected = selectedCategoryIds.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className={`min-h-[44px] sm:min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors border cursor-pointer ${
                      isSelected
                        ? "bg-[var(--navy)] text-white border-[var(--navy)]"
                        : "bg-white text-[var(--navy)] border-[var(--border)] hover:border-[var(--accent)]"
                    }`}
                  >
                    {cat.name}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setAddingCategory((prev) => !prev)}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1 px-3.5 rounded-lg text-xs font-semibold text-[var(--accent)] border border-dashed border-[var(--accent)] hover:bg-[var(--surface)] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add new category</span>
              </button>
            </div>

            {addingCategory && (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] max-w-md">
                <Input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="New category name..."
                  className="flex-1"
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={creatingCategory || !newCategoryName.trim()}
                    onClick={() => void handleQuickCreateCategory()}
                    className="min-h-[40px]"
                  >
                    {creatingCategory ? "Adding..." : "Create"}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setAddingCategory(false);
                      setNewCategoryName("");
                    }}
                    className="min-h-[40px]"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="proj-short">Short Description *</Label>
            <Textarea
              id="proj-short"
              rows={2}
              required
              value={shortDescription}
              onChange={(e) => {
                setShortDescription(e.target.value);
                setMetaDescription(e.target.value);
              }}
              placeholder="Summary displayed on portfolio cards..."
            />
          </div>

          {/* Searchable Multi-Select Active Services */}
          <div className="md:col-span-2 space-y-3 p-4 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <Label htmlFor="proj-service-search">
                Services Provided (Searchable Multi-Select)
              </Label>
              <span className="text-xs text-[var(--subtle)]">
                {selectedServiceIds.length} service
                {selectedServiceIds.length === 1 ? "" : "s"} selected
              </span>
            </div>

            {selectedServiceIds.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {services
                  .filter((s) => selectedServiceIds.includes(s.id))
                  .map((srv) => (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => toggleService(srv.id)}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full bg-[var(--accent)] text-white text-xs font-semibold hover:bg-[var(--accent-hover)] cursor-pointer"
                    >
                      <span>{srv.title}</span>
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ))}
              </div>
            )}

            <div className="relative">
              <Search className="w-4 h-4 text-[var(--subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="proj-service-search"
                type="text"
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                placeholder="Search active services by name..."
                className="pl-9 bg-white"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {filteredServices.length === 0 ? (
                <span className="text-xs text-[var(--subtle)] py-1">
                  No services match &ldquo;{serviceSearch}&rdquo;.
                </span>
              ) : (
                filteredServices.map((srv) => {
                  const selected = selectedServiceIds.includes(srv.id);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => toggleService(srv.id)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        selected
                          ? "bg-[var(--navy)] text-white border-[var(--navy)]"
                          : "bg-white text-[var(--navy)] border-[var(--border)] hover:border-[var(--accent)]"
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5 text-[#60A5FA]" />}
                      <span>{srv.title}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="proj-url">Project URL (Optional)</Label>
            <Input
              id="proj-url"
              type="url"
              value={projectUrl}
              onChange={(e) => setProjectUrl(e.target.value)}
              placeholder="https://example.com"
            />
          </div>

          <div className="md:col-span-2 pt-1">
            <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm font-medium text-[var(--navy)] min-h-[44px]">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-[var(--accent)]"
              />
              <span>Feature on Homepage Selected Work Grid</span>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Section 2: Case Study Narrative */}
      <Card>
        <CardHeader className="border-b border-[var(--border)]">
          <CardTitle>Case Study Narrative</CardTitle>
        </CardHeader>

        <CardContent className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label htmlFor="proj-challenge">The Challenge</Label>
            <Textarea
              id="proj-challenge"
              rows={4}
              value={challenge}
              onChange={(e) => setChallenge(e.target.value)}
              placeholder="What strategic or visual problem was the client facing?"
            />
          </div>

          <div>
            <Label htmlFor="proj-solution">The Solution</Label>
            <Textarea
              id="proj-solution"
              rows={4}
              value={solution}
              onChange={(e) => setSolution(e.target.value)}
              placeholder={`How did ${SITE_CONFIG.name} design and engineer the solution?`}
            />
          </div>

          <div className="md:col-span-2">
            <Label htmlFor="proj-result">The Result</Label>
            <Textarea
              id="proj-result"
              rows={3}
              value={result}
              onChange={(e) => setResult(e.target.value)}
              placeholder="Measurable business impact (e.g. 140% increase in leads)..."
            />
          </div>
        </CardContent>
      </Card>

      {/* Section 3: Media & Gallery */}
      <Card>
        <CardHeader className="border-b border-[var(--border)]">
          <CardTitle>Project Media &amp; Gallery</CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6">
          <ImageUpload images={images} onChange={setImages} />
        </CardContent>
      </Card>

      {/* Section 4: SEO Panel */}
      <Card>
        <CardHeader className="border-b border-[var(--border)]">
          <CardTitle>Search Engine Optimization (SEO)</CardTitle>
        </CardHeader>
        <CardContent className="p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <Label htmlFor="proj-meta-title">Meta Title (50-60 chars)</Label>
              <Input
                id="proj-meta-title"
                type="text"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                placeholder="Case Study Title"
              />
            </div>

            <div>
              <Label htmlFor="proj-meta-desc">Meta Description (140-160 chars)</Label>
              <Textarea
                id="proj-meta-desc"
                rows={2}
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                placeholder="Snippet description for Google search..."
              />
            </div>
          </div>

          <SeoPreview
            title={metaTitle}
            description={metaDescription}
            slug={slug}
            baseUrlPrefix="/portfolio/"
          />
        </CardContent>
      </Card>

      {/* Desktop Footer Save Row */}
      <div className="hidden md:flex items-center justify-end gap-3 pt-4">
        <Link href="/admin/projects">
          <Button type="button" variant="outline" size="default">
            Cancel
          </Button>
        </Link>
        <Button type="submit" variant="primary" size="default" disabled={isSubmitting}>
          {isSubmitting ? "Saving..." : "Save Project"}
        </Button>
      </div>

      {/* Sticky Bottom Save Bar on Mobile */}
      <div className="md:hidden fixed bottom-16 left-0 right-0 z-20 bg-white/95 backdrop-blur-md border-t border-[var(--border)] px-4 py-3 flex items-center gap-3 shadow-[0_-4px_16px_-4px_rgba(11,27,77,0.1)]">
        <Link href="/admin/projects" className="flex-1">
          <Button type="button" variant="outline" size="default" className="w-full">
            Cancel
          </Button>
        </Link>
        <Button
          type="submit"
          variant="primary"
          size="default"
          disabled={isSubmitting}
          className="flex-[2] gap-2"
        >
          <Save className="w-4 h-4" />
          <span>{isSubmitting ? "Saving..." : "Save Project"}</span>
        </Button>
      </div>
    </form>
  );
}

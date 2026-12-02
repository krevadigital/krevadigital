"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createPost, updatePost } from "@/actions/posts";
import { SITE_CONFIG } from "@/lib/site-config";
import { ImageUpload, UploadedImage } from "@/components/admin/image-upload";
import { SeoPreview } from "@/components/admin/seo-preview";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ContentStatus } from "@prisma/client";
import { ArrowLeft, Save, CheckCircle2, AlertCircle } from "lucide-react";

export interface InitialPostData {
  id?: string;
  title?: string;
  slug?: string;
  excerpt?: string;
  content?: string;
  coverImage?: string | null;
  authorName?: string;
  authorRole?: string;
  status?: ContentStatus;
  metaTitle?: string | null;
  metaDescription?: string | null;
  tags?: Array<{ tag?: { name: string }; name?: string } | string>;
}

interface PostFormProps {
  initialPost?: InitialPostData;
}

export function PostForm({ initialPost }: PostFormProps) {
  const router = useRouter();
  const isEditing = Boolean(initialPost);

  const [title, setTitle] = useState(initialPost?.title || "");
  const [slug, setSlug] = useState(initialPost?.slug || "");
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt || "");
  const [content, setContent] = useState(initialPost?.content || "");
  const [authorName, setAuthorName] = useState(
    initialPost?.authorName || "Marcus Vance"
  );
  const [authorRole, setAuthorRole] = useState(
    initialPost?.authorRole || "Creative Director"
  );
  const [status, setStatus] = useState<ContentStatus>(
    initialPost?.status || ContentStatus.PUBLISHED
  );

  const initialTagNames =
    initialPost?.tags
      ?.map((t) => (typeof t === "string" ? t : t.tag?.name || t.name || ""))
      .filter(Boolean)
      .join(", ") || "Design Systems, Architecture, Typography";
  const [tagsInput, setTagsInput] = useState(initialTagNames);

  const initialCoverImages: UploadedImage[] = initialPost?.coverImage
    ? [
        {
          url: initialPost.coverImage,
          alt: initialPost.title || "Article cover",
          isCover: true,
          sortOrder: 0,
        },
      ]
    : [];
  const [images, setImages] = useState<UploadedImage[]>(initialCoverImages);

  const [metaTitle, setMetaTitle] = useState(initialPost?.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState(
    initialPost?.metaDescription || ""
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEditing || !slug) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "")
      );
    }
    if (!metaTitle) {
      setMetaTitle(`${val} | ${SITE_CONFIG.name}`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      if (!title.trim()) throw new Error("Article title is required.");
      if (!excerpt.trim()) throw new Error("Article excerpt is required.");
      if (!content.trim()) throw new Error("Article content is required.");

      const coverUrl = images[0]?.url || undefined;
      const tagNames = tagsInput
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      const payload = {
        title: title.trim(),
        slug: slug.trim(),
        excerpt: excerpt.trim(),
        content: content.trim(),
        coverImage: coverUrl,
        authorName: authorName.trim(),
        authorRole: authorRole.trim(),
        status,
        tagNames,
        metaTitle: metaTitle.trim() || undefined,
        metaDescription: metaDescription.trim() || undefined,
      };

      if (isEditing && initialPost?.id) {
        await updatePost(initialPost.id, payload);
        setSuccess("Article updated successfully.");
      } else {
        const res = await createPost(payload);
        setSuccess("Article created successfully.");
        router.push(`/admin/blog/${res.post.id}`);
      }
      router.refresh();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred while saving."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-20 md:pb-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
        <Link
          href="/admin/blog"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--muted)] hover:text-[var(--navy)] min-h-[44px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Articles</span>
        </Link>

        <div className="hidden md:flex items-center gap-3">
          <Link href="/admin/blog">
            <Button type="button" variant="outline" size="default">
              Cancel
            </Button>
          </Link>
          <Button type="submit" variant="primary" size="default" disabled={saving} className="gap-2">
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving..." : isEditing ? "Update Article" : "Publish Article"}</span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Main Column */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle>Title &amp; Content</CardTitle>
            </CardHeader>
            <CardContent className="p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="post-title">Article Title *</Label>
                  <Input
                    id="post-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="Article headline..."
                  />
                </div>

                <div>
                  <Label htmlFor="post-slug">URL Slug</Label>
                  <Input
                    id="post-slug"
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="article-slug"
                    className="font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <Label htmlFor="post-excerpt" className="mb-0">
                    Excerpt *
                  </Label>
                  <span className="text-xs text-[var(--subtle)]">
                    {excerpt.length} chars
                  </span>
                </div>
                <Textarea
                  id="post-excerpt"
                  required
                  rows={3}
                  value={excerpt}
                  onChange={(e) => {
                    setExcerpt(e.target.value);
                    if (!metaDescription) setMetaDescription(e.target.value.slice(0, 155));
                  }}
                  placeholder="Short summary of the article..."
                />
              </div>

              <div>
                <Label htmlFor="post-content">Body Content *</Label>
                <Textarea
                  id="post-content"
                  required
                  rows={12}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Write your article content here..."
                  className="font-mono text-sm"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle>Cover Image</CardTitle>
            </CardHeader>
            <CardContent className="p-5 sm:p-6">
              <ImageUpload
                images={images}
                onChange={(newImages) => setImages(newImages.slice(0, 1))}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle>Search Engine Optimization (SEO)</CardTitle>
            </CardHeader>
            <CardContent className="p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between mb-1.5">
                    <Label htmlFor="post-meta-title" className="mb-0">
                      Meta Title
                    </Label>
                    <span className="text-xs text-[var(--subtle)]">
                      {metaTitle.length} / 60
                    </span>
                  </div>
                  <Input
                    id="post-meta-title"
                    type="text"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    placeholder={title ? `${title} | ${SITE_CONFIG.name}` : ""}
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1.5">
                    <Label htmlFor="post-meta-desc" className="mb-0">
                      Meta Description
                    </Label>
                    <span className="text-xs text-[var(--subtle)]">
                      {metaDescription.length} / 160
                    </span>
                  </div>
                  <Textarea
                    id="post-meta-desc"
                    rows={2}
                    value={metaDescription}
                    onChange={(e) => setMetaDescription(e.target.value)}
                    placeholder="Appears in Google search snippets..."
                  />
                </div>
              </div>

              <SeoPreview
                title={metaTitle || title || "Article Title"}
                description={metaDescription || excerpt || "Article snippet description."}
                slug={`blog/${slug || "article-slug"}`}
                baseUrlPrefix="/"
              />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Controls Column */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle>Publishing Status</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div>
                <Label htmlFor="post-status">Visibility</Label>
                <select
                  id="post-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ContentStatus)}
                  className="min-h-[44px] w-full px-3 rounded-lg bg-white border border-[var(--border)] text-sm font-medium text-[var(--navy)]"
                >
                  <option value={ContentStatus.PUBLISHED}>Published (Live)</option>
                  <option value={ContentStatus.DRAFT}>Draft (Internal Only)</option>
                  <option value={ContentStatus.ARCHIVED}>Archived</option>
                </select>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="default"
                disabled={saving}
                className="w-full hidden md:inline-flex gap-2"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? "Saving..." : isEditing ? "Update Article" : "Publish Article"}</span>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle>Author Details</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-4">
              <div>
                <Label htmlFor="post-author">Author Name</Label>
                <Input
                  id="post-author"
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="post-role">Author Role</Label>
                <Input
                  id="post-role"
                  type="text"
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-[var(--border)]">
              <CardTitle>Tags</CardTitle>
            </CardHeader>
            <CardContent className="p-5 space-y-2">
              <Label htmlFor="post-tags">Comma-separated tags</Label>
              <Input
                id="post-tags"
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="Design Systems, Typography, Next.js"
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Sticky Bottom Save Bar on Mobile */}
      <div className="md:hidden fixed bottom-16 left-0 right-0 z-20 bg-white/95 backdrop-blur-md border-t border-[var(--border)] px-4 py-3 flex items-center gap-3 shadow-[0_-4px_16px_-4px_rgba(11,27,77,0.1)]">
        <Link href="/admin/blog" className="flex-1">
          <Button type="button" variant="outline" size="default" className="w-full">
            Cancel
          </Button>
        </Link>
        <Button
          type="submit"
          variant="primary"
          size="default"
          disabled={saving}
          className="flex-[2] gap-2"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? "Saving..." : isEditing ? "Update" : "Publish"}</span>
        </Button>
      </div>
    </form>
  );
}

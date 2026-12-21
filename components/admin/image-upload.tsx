"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Star, Plus, Upload, Loader2, AlertCircle } from "lucide-react";

export interface UploadedImage {
  url: string;
  alt: string;
  isCover: boolean;
  sortOrder: number;
}

interface ImageUploadProps {
  images: UploadedImage[];
  onChange: (images: UploadedImage[]) => void;
}

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB per image

export function ImageUpload({ images, onChange }: ImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [newUrl, setNewUrl] = useState("");
  const [newAlt, setNewAlt] = useState("");
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleAddDirect = () => {
    if (!newUrl) return;
    setUploadError(null);
    const isFirst = images.length === 0;
    const updated = [
      ...images,
      {
        url: newUrl.trim(),
        alt: newAlt.trim() || "Project showcase image",
        isCover: isFirst,
        sortOrder: images.length,
      },
    ];
    onChange(updated);
    setNewUrl("");
    setNewAlt("");
  };

  const handleDeviceFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    e.target.value = "";

    setUploadError(null);

    for (const file of files) {
      if (!file.type.startsWith("image/")) {
        setUploadError(`"${file.name}" is not a valid image file.`);
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setUploadError(`"${file.name}" exceeds the 10 MB file size limit.`);
        return;
      }
    }

    setUploadingFiles(true);

    try {
      const sigRes = await fetch("/api/upload", {
        method: "POST",
        credentials: "same-origin",
      });
      const sigData = (await sigRes.json().catch(() => ({}))) as {
        signature?: string;
        timestamp?: number;
        cloudName?: string;
        apiKey?: string;
        folder?: string;
        error?: string;
      };

      if (
        !sigRes.ok ||
        !sigData.signature ||
        !sigData.cloudName ||
        !sigData.apiKey ||
        !sigData.timestamp ||
        !sigData.folder
      ) {
        throw new Error(
          sigData.error || "Could not initialize image upload. Paste a URL instead."
        );
      }

      const uploadedResults: UploadedImage[] = [];

      for (let i = 0; i < files.length; i += 1) {
        const file = files[i];
        const fd = new FormData();
        fd.append("file", file);
        fd.append("signature", sigData.signature);
        fd.append("timestamp", String(sigData.timestamp));
        fd.append("api_key", sigData.apiKey);
        fd.append("folder", sigData.folder);

        const uploadRes = await fetch(
          `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`,
          {
            method: "POST",
            body: fd,
          }
        );

        const uploadJson = (await uploadRes.json().catch(() => ({}))) as {
          secure_url?: string;
          error?: { message?: string };
        };

        if (!uploadRes.ok || !uploadJson.secure_url) {
          throw new Error(
            uploadJson.error?.message || `Failed to upload "${file.name}".`
          );
        }

        const baseAlt = file.name.replace(/\.[^/.]+$/, "").replace(/[-_]+/g, " ");
        uploadedResults.push({
          url: uploadJson.secure_url,
          alt: newAlt.trim() || baseAlt || "Project showcase image",
          isCover: images.length === 0 && i === 0,
          sortOrder: images.length + i,
        });
      }

      onChange([...images, ...uploadedResults]);
      if (newAlt) setNewAlt("");
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Failed to upload selected image(s)."
      );
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleSetCover = (index: number) => {
    const updated = images.map((img, i) => ({
      ...img,
      isCover: i === index,
    }));
    onChange(updated);
  };

  const handleRemove = (index: number) => {
    const updated = images
      .filter((_, i) => i !== index)
      .map((img, i) => ({ ...img, sortOrder: i }));
    if (updated.length > 0 && !updated.some((img) => img.isCover)) {
      updated[0].isCover = true;
    }
    onChange(updated);
  };

  const handleAltChange = (index: number, alt: string) => {
    const updated = [...images];
    updated[index] = { ...updated[index], alt };
    onChange(updated);
  };

  return (
    <div className="space-y-5">
      {/* Existing Images Gallery */}
      {images.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {images.map((img, idx) => (
            <div
              key={`${img.url}-${idx}`}
              className={`p-3 rounded-xl bg-white border ${
                img.isCover
                  ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/20"
                  : "border-[var(--border)]"
              } space-y-3 relative group`}
            >
              <div className="relative aspect-[4/3] w-full rounded-lg bg-[var(--surface)] overflow-hidden">
                <Image
                  src={img.url}
                  alt={img.alt || "Uploaded image"}
                  fill
                  sizes="(max-width: 640px) 100vw, 300px"
                  className="object-cover"
                />

                {img.isCover && (
                  <span className="absolute top-2 left-2 rounded-md bg-[var(--accent)] text-white px-2 py-0.5 text-[10px] font-semibold uppercase">
                    Cover
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  aria-label="Remove image"
                  className="absolute top-2 right-2 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg bg-[var(--navy)]/80 hover:bg-[var(--navy)] text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div>
                <Label className="text-[11px]">Alt Text (SEO)</Label>
                <Input
                  type="text"
                  value={img.alt}
                  onChange={(e) => handleAltChange(idx, e.target.value)}
                  placeholder="Descriptive alt text..."
                />
              </div>

              {!img.isCover && (
                <button
                  type="button"
                  onClick={() => handleSetCover(idx)}
                  className="min-h-[36px] text-xs font-semibold text-[var(--accent)] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>Set as Primary Cover</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Upload from Device OR Add Image URL */}
      <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-dashed border-[var(--border-strong)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--navy)] block">
              Upload From Device or Paste Image URL
            </span>
            <span className="text-xs text-[var(--subtle)]">
              Select one or more image files from your computer (max 10 MB each), or add an image URL below.
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={handleDeviceFilesSelected}
            className="hidden"
          />

          <Button
            type="button"
            variant="outline"
            disabled={uploadingFiles}
            onClick={() => fileInputRef.current?.click()}
            className="gap-2 shrink-0 bg-white"
          >
            {uploadingFiles ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[var(--accent)]" />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 text-[var(--accent)]" />
                <span>Choose Files from Device</span>
              </>
            )}
          </Button>
        </div>

        {uploadError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{uploadError}</span>
          </div>
        )}

        <div className="pt-3 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6">
            <Input
              type="url"
              value={newUrl}
              disabled={uploadingFiles}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="Or paste Cloudinary / Unsplash URL..."
            />
          </div>

          <div className="sm:col-span-4">
            <Input
              type="text"
              value={newAlt}
              disabled={uploadingFiles}
              onChange={(e) => setNewAlt(e.target.value)}
              placeholder="Alt text description"
            />
          </div>

          <div className="sm:col-span-2">
            <Button
              type="button"
              variant="primary"
              size="default"
              onClick={handleAddDirect}
              disabled={!newUrl || uploadingFiles}
              className="w-full gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

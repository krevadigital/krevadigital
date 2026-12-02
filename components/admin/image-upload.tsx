"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, Star, Plus } from "lucide-react";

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

export function ImageUpload({ images, onChange }: ImageUploadProps) {
  const [newUrl, setNewUrl] = useState("");
  const [newAlt, setNewAlt] = useState("");

  const handleAddDirect = () => {
    if (!newUrl) return;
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

  const handleSetCover = (index: number) => {
    const updated = images.map((img, i) => ({
      ...img,
      isCover: i === index,
    }));
    onChange(updated);
  };

  const handleRemove = (index: number) => {
    const updated = images.filter((_, i) => i !== index);
    if (updated.length > 0 && !updated.some((img) => img.isCover)) {
      updated[0].isCover = true;
    }
    onChange(updated);
  };

  const handleAltChange = (index: number, alt: string) => {
    const updated = [...images];
    updated[index].alt = alt;
    onChange(updated);
  };

  return (
    <div className="space-y-5">
      {/* Existing Images Gallery */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {images.map((img, idx) => (
          <div
            key={idx}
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

      {/* Add Image URL */}
      <div className="p-4 rounded-xl bg-[var(--surface-subtle)] border border-dashed border-[var(--border-strong)] space-y-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--navy)] block">
          Add Media Asset URL
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6">
            <Input
              type="url"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="Paste Cloudinary / Unsplash URL..."
            />
          </div>

          <div className="sm:col-span-4">
            <Input
              type="text"
              value={newAlt}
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
              disabled={!newUrl}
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

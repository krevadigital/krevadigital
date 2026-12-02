"use client";

import React, { useState } from "react";
import Image from "next/image";
import { deleteMediaAsset, saveMediaAsset } from "@/actions/media";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Upload,
  Search,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  ImageIcon,
  CheckCircle2,
} from "lucide-react";

interface MediaAsset {
  id: string;
  url: string;
  publicId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  altText: string | null;
  width: number | null;
  height: number | null;
  createdAt: Date | string;
}

export function MediaLibraryClient({
  initialAssets,
}: {
  initialAssets: MediaAsset[];
}) {
  const [assets, setAssets] = useState<MediaAsset[]>(initialAssets);
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [notification, setNotification] = useState<string | null>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [newAlt, setNewAlt] = useState("");

  const filtered = assets.filter((a) => {
    const q = query.toLowerCase();
    return (
      a.fileName.toLowerCase().includes(q) ||
      (a.altText && a.altText.toLowerCase().includes(q))
    );
  });

  const handleCopyUrl = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete asset "${name}"?`)) return;

    try {
      await deleteMediaAsset(id);
      setAssets(assets.filter((a) => a.id !== id));
      setNotification(`Asset "${name}" deleted.`);
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to delete media asset");
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      const saved = await saveMediaAsset({
        url: data.url,
        publicId: data.public_id || `asset_${Date.now()}`,
        fileName: file.name,
        fileType: file.type || "image/jpeg",
        fileSize: file.size || 0,
        width: data.width || 1200,
        height: data.height || 800,
        altText: file.name.replace(/\.[^/.]+$/, ""),
      });

      if (saved.asset) {
        setAssets([saved.asset, ...assets]);
        setNotification(`Asset "${file.name}" uploaded successfully.`);
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to upload image file");
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddDirectUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl) return;

    setIsUploading(true);
    try {
      const fileName = newUrl.split("/").pop()?.split("?")[0] || "image.jpg";
      const saved = await saveMediaAsset({
        url: newUrl,
        publicId: `ext_${Date.now()}`,
        fileName,
        fileType: "image/jpeg",
        fileSize: 150000,
        altText: newAlt || fileName,
      });

      if (saved.asset) {
        setAssets([saved.asset, ...assets]);
        setNotification("Media asset catalogued.");
        setNewUrl("");
        setNewAlt("");
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : "Failed to add media URL");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {notification && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notification}</span>
        </div>
      )}

      {/* Upload & URL Catalogue Panel */}
      <Card>
        <CardHeader className="border-b border-[var(--border)]">
          <CardTitle>Add Media Asset</CardTitle>
        </CardHeader>
        <CardContent className="p-5 space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <label className="cursor-pointer min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors text-xs sm:text-sm font-semibold">
              <Upload className="w-4 h-4" />
              <span>
                {isUploading ? "Uploading..." : "Upload File (Cloudinary)"}
              </span>
              <input
                type="file"
                accept="image/*"
                disabled={isUploading}
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            <span className="text-xs text-[var(--subtle)] text-center sm:text-left">
              or add an image URL directly below
            </span>
          </div>

          <form
            onSubmit={handleAddDirectUrl}
            className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1"
          >
            <div className="md:col-span-6">
              <Input
                type="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://images.unsplash.com/... or https://res.cloudinary.com/..."
              />
            </div>
            <div className="md:col-span-4">
              <Input
                type="text"
                value={newAlt}
                onChange={(e) => setNewAlt(e.target.value)}
                placeholder="SEO alt text description"
              />
            </div>
            <div className="md:col-span-2">
              <Button
                type="submit"
                variant="outline"
                size="default"
                disabled={!newUrl || isUploading}
                className="w-full"
              >
                Add Asset
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Search Bar */}
      <Card className="p-3.5 sm:p-4 flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by filename or alt text..."
            className="pl-9"
          />
        </div>
        <span className="text-xs font-medium text-[var(--subtle)] shrink-0">
          {filtered.length} {filtered.length === 1 ? "asset" : "assets"}
        </span>
      </Card>

      {/* Media Asset Grid */}
      {filtered.length === 0 ? (
        <Card className="p-12 text-center text-[var(--subtle)] text-sm">
          <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-60" />
          <span>No media assets catalogued yet. Upload an image above.</span>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.map((asset) => {
            const isCopied = copiedId === asset.id;
            const sizeKb = Math.round(asset.fileSize / 1024);

            return (
              <Card
                key={asset.id}
                className="group flex flex-col overflow-hidden hover:border-[var(--accent)] transition-colors"
              >
                <div className="relative aspect-[4/3] bg-[var(--surface)] overflow-hidden">
                  <Image
                    src={asset.url}
                    alt={asset.altText || asset.fileName}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>

                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div
                      className="font-mono text-xs font-semibold text-[var(--navy)] truncate"
                      title={asset.fileName}
                    >
                      {asset.fileName}
                    </div>
                    {asset.altText && (
                      <div
                        className="text-xs text-[var(--muted)] truncate mt-0.5"
                        title={asset.altText}
                      >
                        {asset.altText}
                      </div>
                    )}
                  </div>

                  <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-1">
                    <span className="text-xs text-[var(--subtle)]">
                      {sizeKb > 0 ? `${sizeKb} KB` : "CDN"}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleCopyUrl(asset.id, asset.url)}
                        title="Copy URL"
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-[var(--navy)] hover:bg-[var(--surface)] cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                      <a
                        href={asset.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open full size"
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-[var(--navy)] hover:bg-[var(--surface)]"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDelete(asset.id, asset.fileName)}
                        title="Delete asset"
                        className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

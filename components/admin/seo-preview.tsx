"use client";

import React from "react";
import { SITE_CONFIG } from "@/lib/site-config";
import { Globe, AlertTriangle, CheckCircle2 } from "lucide-react";

interface SeoPreviewProps {
  title: string;
  description: string;
  slug: string;
  baseUrlPrefix?: string;
}

export function SeoPreview({
  title,
  description,
  slug,
  baseUrlPrefix = "/portfolio/",
}: SeoPreviewProps) {
  const displayTitle = title
    ? `${title} | ${SITE_CONFIG.name}`
    : `Project Title | ${SITE_CONFIG.name}`;
  const displayDesc =
    description ||
    "Add a meta description to control how this page appears in Google search engine results.";
  const displayUrl = `${SITE_CONFIG.domain}${baseUrlPrefix}${slug || "project-slug"}`;

  const titleLen = (title || "").length;
  const descLen = (description || "").length;

  const isTitleOptimal = titleLen >= 40 && titleLen <= 65;
  const isDescOptimal = descLen >= 120 && descLen <= 165;

  return (
    <div className="rounded-xl bg-[var(--surface-subtle)] border border-[var(--border)] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <span className="text-xs uppercase tracking-wider text-[var(--navy)] flex items-center gap-1.5 font-semibold">
          <Globe className="w-4 h-4 text-[var(--accent)]" />
          <span>Search Engine Result Preview (SERP)</span>
        </span>
        <span className="text-xs text-[var(--subtle)]">
          Google Snippet Preview
        </span>
      </div>

      <div className="p-4 rounded-lg bg-white border border-[var(--border)] space-y-1.5 max-w-2xl font-sans">
        <div className="flex items-center gap-2 text-xs text-[#202124] overflow-hidden">
          <div className="w-4 h-4 rounded-full bg-[var(--navy)] flex items-center justify-center text-[9px] text-white font-bold shrink-0">
            K
          </div>
          <span className="text-xs text-[#4d5156] truncate">{displayUrl}</span>
        </div>

        <h3 className="text-base sm:text-lg text-[#1a0dab] hover:underline cursor-pointer font-medium leading-snug line-clamp-1">
          {displayTitle}
        </h3>

        <p className="text-xs sm:text-sm text-[#4d5156] leading-relaxed line-clamp-2">
          {displayDesc}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
        <div className="flex items-center justify-between p-3 rounded-lg bg-white border border-[var(--border)]">
          <div>
            <span className="text-[var(--subtle)] block text-[11px] uppercase font-medium">
              Title Length
            </span>
            <span
              className={`font-semibold ${
                isTitleOptimal ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {titleLen} / 60 chars
            </span>
          </div>
          {isTitleOptimal ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          )}
        </div>

        <div className="flex items-center justify-between p-3 rounded-lg bg-white border border-[var(--border)]">
          <div>
            <span className="text-[var(--subtle)] block text-[11px] uppercase font-medium">
              Description Length
            </span>
            <span
              className={`font-semibold ${
                isDescOptimal ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {descLen} / 160 chars
            </span>
          </div>
          {isDescOptimal ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface AdminAvatarProps {
  name?: string | null;
  email?: string | null;
  src?: string | null;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

function getInitials(name?: string | null, email?: string | null): string {
  const cleanName = (name || "").trim();
  if (cleanName) {
    const parts = cleanName.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return cleanName.slice(0, 2).toUpperCase();
  }
  const cleanEmail = (email || "AD").trim();
  return cleanEmail.slice(0, 2).toUpperCase();
}

const SIZE_CLASSES: Record<NonNullable<AdminAvatarProps["size"]>, string> = {
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-16 h-16 text-lg",
  xl: "w-24 h-24 text-2xl",
};

const SIZE_PX: Record<NonNullable<AdminAvatarProps["size"]>, number> = {
  sm: 32,
  md: 40,
  lg: 64,
  xl: 96,
};

export function AdminAvatar({
  name,
  email,
  src,
  size = "sm",
  className,
}: AdminAvatarProps) {
  const px = SIZE_PX[size];
  const initials = getInitials(name, email);

  if (src) {
    return (
      <span
        className={cn(
          "relative inline-flex shrink-0 overflow-hidden rounded-full bg-[var(--surface)] border border-[var(--border)]",
          SIZE_CLASSES[size],
          className
        )}
      >
        <Image
          src={src}
          alt={name || email || "Admin avatar"}
          width={px}
          height={px}
          unoptimized={src.startsWith("blob:") || src.startsWith("data:")}
          className="w-full h-full object-cover"
        />
      </span>
    );
  }

  return (
    <span
      aria-label={name || email || "Administrator"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white font-bold select-none",
        SIZE_CLASSES[size],
        className
      )}
    >
      {initials}
    </span>
  );
}

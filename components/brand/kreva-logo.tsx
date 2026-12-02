import React from "react";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { SITE_CONFIG } from "@/lib/site-config";

interface KrevaLogoProps {
  variant?: "full" | "mark";
  surface?: "light" | "dark";
  size?: "sm" | "navbar" | "lg";
  href?: string | null;
  brandName?: string;
  className?: string;
}

export function KrevaLogo({
  variant = "full",
  surface = "light",
  size = "navbar",
  href = "/",
  brandName,
  className,
}: KrevaLogoProps) {
  const displayName = brandName || SITE_CONFIG.name;
  const isNavbar = size === "navbar";
  const isLarge = size === "lg";

  const iconSizeClass = isNavbar
    ? "h-8 w-8 md:h-10 md:w-10"
    : isLarge
    ? "h-11 w-11 md:h-12 md:w-12"
    : "h-8 w-8";

  const imageSrc =
    variant === "mark" ? SITE_CONFIG.logo.mark : SITE_CONFIG.logo.full;

  const content = (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 sm:gap-3 select-none shrink-0",
        className
      )}
    >
      <span
        className={cn(
          "relative shrink-0 overflow-hidden rounded-lg flex items-center justify-center",
          iconSizeClass,
          surface === "dark"
            ? "bg-white p-0.5 shadow-sm ring-1 ring-white/20"
            : "bg-white border border-[var(--border)] shadow-xs"
        )}
      >
        <Image
          src={imageSrc}
          alt={SITE_CONFIG.logo.alt}
          fill
          sizes={isLarge ? "48px" : "(max-width: 768px) 32px, 40px"}
          priority={isNavbar}
          className="object-contain"
        />
      </span>

      {variant === "full" && (
        <span
          className={cn(
            "font-bold tracking-tight whitespace-nowrap leading-none",
            isLarge ? "text-xl sm:text-2xl" : "text-base sm:text-xl",
            surface === "dark" ? "text-white" : "text-[var(--navy)]"
          )}
        >
          {displayName}
        </span>
      )}
    </span>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={`${displayName} home`}
        className="inline-flex items-center py-1 pr-2 focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded-lg"
      >
        {content}
      </Link>
    );
  }

  return content;
}

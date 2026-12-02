"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  side?: "right" | "bottom" | "left";
  children: React.ReactNode;
  className?: string;
}

export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  side = "bottom",
  children,
  className,
}: SheetProps) {
  useEffect(() => {
    if (!open) {
      document.body.style.overflow = "";
      return;
    }

    document.body.style.overflow = "hidden";
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onOpenChange(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onOpenChange]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title || "Panel"}
      className="fixed inset-0 z-50 flex"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[var(--navy)]/45 backdrop-blur-xs transition-opacity"
        onClick={() => onOpenChange(false)}
      />

      {/* Panel */}
      <div
        className={cn(
          "relative z-10 bg-white text-[var(--navy)] shadow-2xl flex flex-col overflow-hidden",
          side === "bottom" &&
            "mt-auto w-full max-h-[85dvh] rounded-t-2xl border-t border-[var(--border)] pb-[env(safe-area-inset-bottom)] animate-in slide-in-from-bottom duration-200",
          side === "right" &&
            "ml-auto h-dvh w-full max-w-lg border-l border-[var(--border)] animate-in slide-in-from-right duration-200",
          side === "left" &&
            "mr-auto h-dvh w-full max-w-sm border-r border-[var(--border)] animate-in slide-in-from-left duration-200",
          className
        )}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border)] shrink-0">
          <div>
            {title && (
              <h2 className="text-base sm:text-lg font-bold text-[var(--navy)]">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-xs text-[var(--muted)] mt-0.5">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close panel"
            className="min-w-[44px] min-h-[44px] -mr-2 -mt-1 inline-flex items-center justify-center rounded-lg text-[var(--muted)] hover:text-[var(--navy)] hover:bg-[var(--surface)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}

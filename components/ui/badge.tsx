import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "secondary" | "outline" | "success" | "warning" | "destructive";
}

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold transition-colors whitespace-nowrap",
        variant === "default" && "bg-[var(--accent)] text-white",
        variant === "secondary" && "bg-[var(--surface)] text-[var(--navy)] border border-[var(--border)]",
        variant === "outline" && "border border-[var(--border-strong)] text-[var(--navy)] bg-white",
        variant === "success" && "bg-emerald-50 text-emerald-700 border border-emerald-200",
        variant === "warning" && "bg-amber-50 text-amber-800 border border-amber-200",
        variant === "destructive" && "bg-red-50 text-red-700 border border-red-200",
        className
      )}
      {...props}
    />
  );
}

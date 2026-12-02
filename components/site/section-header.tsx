import React from "react";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
  dark?: boolean;
}

export function SectionHeader({
  title,
  description,
  action,
  className,
  dark = false,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-8",
        className
      )}
    >
      <div className="max-w-[65ch]">
        <h2
          className={cn(
            "text-fluid-h2 font-bold tracking-tight",
            dark ? "text-white" : "text-[var(--navy)]"
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              "mt-3 text-base sm:text-[1.0625rem] leading-relaxed",
              dark ? "text-blue-100/80" : "text-[var(--muted)]"
            )}
          >
            {description}
          </p>
        )}
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

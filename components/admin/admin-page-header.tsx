import React from "react";

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  badge?: string;
  action?: React.ReactNode;
}

export function AdminPageHeader({
  title,
  description,
  badge,
  action,
}: AdminPageHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border)]">
      <div className="space-y-1 min-w-0">
        {badge && (
          <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
            {badge}
          </span>
        )}
        <h1 className="admin-h1 text-[var(--navy)] truncate">{title}</h1>
        {description && (
          <p className="text-xs sm:text-sm text-[var(--muted)] max-w-[65ch]">
            {description}
          </p>
        )}
      </div>

      {action && (
        <div className="shrink-0 flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          {action}
        </div>
      )}
    </div>
  );
}

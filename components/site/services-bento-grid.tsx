import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import type { ServiceItemDTO } from "@/lib/data";
import { getServiceIconComponent, resolveHireAction } from "@/lib/service-icons";
import { cn } from "@/lib/utils";

interface ServicesBentoGridProps {
  services: ServiceItemDTO[];
}

export function ServicesBentoGrid({ services }: ServicesBentoGridProps) {
  if (!services || services.length === 0) return null;

  return (
    <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      {services.map((service, index) => {
        const isFeatured = index === 0;
        // Balance 4-column desktop bento when count leaves 2 trailing cells (e.g. 6 services)
        const isBalancingTail =
          services.length >= 6 &&
          services.length % 4 === 2 &&
          index === services.length - 1;

        const IconComponent = getServiceIconComponent(service.icon, index);
        const hireAction = resolveHireAction(service);
        const topDeliverables = service.deliverables.slice(0, 3);

        return (
          <article
            key={service.id}
            className={cn(
              "group relative flex flex-col justify-between rounded-2xl border p-4 sm:p-6 transition-all duration-200 motion-reduce:transition-none",
              "hover:-translate-y-0.5 motion-reduce:hover:transform-none hover:border-[var(--accent)] hover:shadow-[0_14px_32px_-12px_rgba(14,79,202,0.18)]",
              "focus-within:border-[var(--accent)] focus-within:shadow-[0_14px_32px_-12px_rgba(14,79,202,0.18)]",
              isFeatured
                ? "md:col-span-2 bg-gradient-to-br from-white via-[var(--surface)]/70 to-[var(--surface-subtle)] border-[var(--border-strong)]"
                : isBalancingTail
                  ? "lg:col-span-2 bg-[var(--surface-subtle)] border-[var(--border)] hover:bg-white"
                  : "bg-[var(--surface-subtle)] border-[var(--border)] hover:bg-white"
            )}
          >
            {/* Card Body */}
            <div className="space-y-4">
              {/* Visual Icon or Uploaded Image */}
              <div className="flex items-center justify-between gap-3">
                {service.imageUrl ? (
                  <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-[var(--border)] bg-white shrink-0">
                    <Image
                      src={service.imageUrl}
                      alt={service.title}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-[var(--surface)] text-[var(--accent)] group-hover:bg-[var(--accent)] group-hover:text-white flex items-center justify-center transition-colors duration-200 motion-reduce:transition-none shrink-0">
                    <IconComponent className="w-5 h-5" />
                  </div>
                )}

                {isFeatured && (
                  <span className="px-2.5 py-1 rounded-full bg-white border border-[var(--border)] text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)]">
                    Featured Capability
                  </span>
                )}
              </div>

              <div>
                <h3 className="text-fluid-h3 font-bold text-[var(--navy)] leading-snug">
                  {service.title}
                </h3>
                <p className="mt-2 text-sm text-[var(--muted)] leading-relaxed line-clamp-2">
                  {service.shortDescription}
                </p>
              </div>

              {/* Top 3 Deliverables */}
              {topDeliverables.length > 0 && (
                <ul className="space-y-1.5 pt-1">
                  {topDeliverables.map((item, dIdx) => (
                    <li
                      key={dIdx}
                      className="flex items-start gap-2 text-xs text-[var(--navy)]/90"
                    >
                      <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
                      <span className="line-clamp-1">{item}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Reserved Bottom Action Row (Never shifts height; stretched primary link + Hire action) */}
            <div className="mt-5 pt-4 border-t border-[var(--border)]/80 min-h-[52px] flex flex-wrap items-center justify-between gap-3">
              <Link
                href={`/services/${service.slug}`}
                aria-label={`Learn more about ${service.title}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] after:absolute after:inset-0 after:z-0 focus:outline-none min-h-[44px]"
              >
                <span>Learn more</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none" />
              </Link>

              {hireAction && (
                <Link
                  href={`/contact?service=${encodeURIComponent(service.slug)}&hire=${encodeURIComponent(hireAction.queryValue)}`}
                  className={cn(
                    "relative z-10 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-xs font-semibold shadow-sm",
                    "transition-all duration-200 motion-reduce:transition-none",
                    "[@media(hover:hover)]:opacity-0 [@media(hover:hover)]:translate-y-2 [@media(hover:hover)]:pointer-events-none",
                    "[@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-hover:translate-y-0 [@media(hover:hover)]:group-hover:pointer-events-auto",
                    "[@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-focus-within:translate-y-0 [@media(hover:hover)]:group-focus-within:pointer-events-auto",
                    "focus-visible:opacity-100 focus-visible:translate-y-0 focus-visible:pointer-events-auto"
                  )}
                >
                  <span>{hireAction.label}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

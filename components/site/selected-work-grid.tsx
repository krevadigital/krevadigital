import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectedWorkProject {
  id: string;
  title: string;
  slug: string;
  clientName: string;
  year: string;
  shortDescription: string;
  coverImage: string;
  servicesProvided: string[];
  services?: Array<{ id: string; title: string; slug: string }>;
  categories?: Array<{ name: string; slug: string }>;
}

interface SelectedWorkGridProps {
  projects: SelectedWorkProject[];
}

export function SelectedWorkGrid({ projects }: SelectedWorkGridProps) {
  const items = projects.slice(0, 4);
  if (items.length === 0) return null;

  return (
    <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6">
      {items.map((project, idx) => {
        // Asymmetric grid spans: 7/5 on row 1, 5/7 on row 2
        const spanClass =
          idx === 0 || idx === 3 ? "md:col-span-7" : "md:col-span-5";
        const aspectClass =
          idx === 0 || idx === 3
            ? "min-h-[260px] sm:min-h-[330px] md:min-h-[360px]"
            : "min-h-[260px] sm:min-h-[330px] md:min-h-[360px] lg:min-h-[380px]";

        const chips =
          project.services && project.services.length > 0
            ? project.services.slice(0, 3).map((s) => ({
                label: s.title,
                href: `/services/${s.slug}`,
              }))
            : project.servicesProvided.slice(0, 3).map((label) => ({
                label,
                href: null as string | null,
              }));

        return (
          <article
            key={project.id}
            className={cn(
              "group relative rounded-2xl overflow-hidden border border-[var(--border)] bg-[var(--navy)] hover:border-[var(--accent)] transition-all duration-300 shadow-sm hover:shadow-xl",
              spanClass,
              aspectClass
            )}
          >
            <Image
              src={project.coverImage}
              alt={project.title}
              fill
              sizes={
                idx === 0 || idx === 3
                  ? "(max-width: 768px) 100vw, 58vw"
                  : "(max-width: 768px) 100vw, 42vw"
              }
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:transform-none"
            />

            {/* Gradient Overlay: always legible on touch devices, intensifies cleanly on desktop hover/focus */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#05164B]/95 via-[#05164B]/45 to-[#05164B]/10 [@media(hover:hover)]:from-[#05164B]/90 [@media(hover:hover)]:via-[#05164B]/30 [@media(hover:hover)]:group-hover:via-[#05164B]/60 [@media(hover:hover)]:group-focus-within:via-[#05164B]/60 transition-colors duration-300"
            />

            {/* Top Row Meta + Arrow Icon */}
            <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between gap-3 pointer-events-none">
              <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-white truncate max-w-[75%]">
                {project.clientName} &bull; {project.year}
              </span>
              <span className="w-10 h-10 rounded-full bg-white text-[var(--navy)] flex items-center justify-center shadow-md transition-transform duration-200 group-hover:bg-[var(--accent)] group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none shrink-0">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>

            {/* Bottom Content Overlay */}
            <div className="relative z-10 h-full flex flex-col justify-end p-5 sm:p-6 pt-20">
              <div className="space-y-3">
                <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-white leading-snug">
                  <Link
                    href={`/portfolio/${project.slug}`}
                    className="after:absolute after:inset-0 after:z-0 focus:outline-none"
                  >
                    {project.title}
                  </Link>
                </h3>

                <p className="text-xs sm:text-sm text-blue-100/90 line-clamp-2 max-w-[54ch]">
                  {project.shortDescription}
                </p>

                {chips.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {chips.map((chip) =>
                      chip.href ? (
                        <Link
                          key={chip.label}
                          href={chip.href}
                          className="relative z-20 px-2.5 py-1 rounded-md bg-white/15 hover:bg-[var(--accent)] backdrop-blur-sm border border-white/20 text-[11px] font-semibold text-white transition-colors"
                        >
                          {chip.label}
                        </Link>
                      ) : (
                        <span
                          key={chip.label}
                          className="px-2.5 py-1 rounded-md bg-white/15 backdrop-blur-sm border border-white/20 text-[11px] font-semibold text-white"
                        >
                          {chip.label}
                        </span>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

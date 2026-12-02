import React from "react";
import { getPublicStatistics } from "@/lib/data";
import { formatStatisticValue } from "@/lib/validations/statistic";

export function HomepageStatsSkeleton() {
  return (
    <section
      aria-label="Loading agency statistics"
      className="bg-[var(--navy)] text-white border-b border-white/10"
    >
      <div className="container-kreva py-6 sm:py-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="space-y-2 animate-pulse">
              <div className="h-7 sm:h-8 w-16 rounded bg-white/15" />
              <div className="h-3.5 w-28 rounded bg-white/10" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export async function HomepageStatsStrip() {
  const { statistics, error } = await getPublicStatistics();

  if (error) {
    return (
      <section
        aria-label="Key agency metrics"
        className="bg-[var(--navy)] text-white border-b border-white/10"
      >
        <div className="container-kreva py-5 sm:py-6">
          <p className="text-xs sm:text-sm text-blue-200/80">
            Agency statistics are temporarily unavailable.
          </p>
        </div>
      </section>
    );
  }

  if (statistics.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="Key agency metrics"
      className="bg-[var(--navy)] text-white border-b border-white/10"
    >
      <div className="container-kreva py-5 sm:py-7">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8">
          {statistics.map((stat, idx) => {
            const isHighlighted =
              statistics.length >= 2 && idx === statistics.length - 1;

            return (
              <div key={stat.id} className="flex flex-col min-w-0">
                <span
                  className={`text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight ${
                    isHighlighted ? "text-[#60A5FA]" : "text-white"
                  }`}
                >
                  {formatStatisticValue(stat)}
                </span>
                <span className="text-xs sm:text-sm text-blue-200/85 mt-0.5 leading-snug">
                  {stat.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

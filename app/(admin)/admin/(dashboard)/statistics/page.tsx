import React from "react";
import { prisma } from "@/lib/prisma";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  StatisticsManagerClient,
  type AdminStatisticRow,
} from "./statistics-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminStatisticsPage() {
  let statistics: AdminStatisticRow[] = [];
  let loadError: string | null = null;

  try {
    statistics = await prisma.statistic.findMany({
      orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    });
  } catch (err) {
    console.error("Failed to fetch admin statistics:", err);
    loadError = "Unable to load statistics from PostgreSQL right now.";
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Website Content"
        title="Homepage Statistics"
        description="Manage the key metrics shown in the dark navy strip on the public homepage."
      />

      {loadError ? (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {loadError}
        </div>
      ) : (
        <StatisticsManagerClient initialStatistics={statistics} />
      )}
    </div>
  );
}

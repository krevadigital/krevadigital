import React from "react";
import { ContentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCategories, getAllServices } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ProjectForm } from "@/components/admin/project-form";

export const dynamic = "force-dynamic";

export default async function NewProjectPage() {
  const [categories, dbServices] = await Promise.all([
    getCategories(),
    prisma.service
      .findMany({
        where: { status: { not: ContentStatus.ARCHIVED } },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, title: true, slug: true, status: true },
      })
      .catch(async () => {
        const all = await getAllServices();
        return all.map((s) => ({
          id: s.id,
          title: s.title,
          slug: s.slug,
          status: s.status,
        }));
      }),
  ]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="New Project"
        title="Create Project Case Study"
        description="Publish a new portfolio case study, assign services and categories, and configure SEO metadata."
      />

      <ProjectForm categories={categories} services={dbServices} />
    </div>
  );
}

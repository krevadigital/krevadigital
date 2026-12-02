import React from "react";
import { notFound } from "next/navigation";
import { ContentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCategories, getAllServices } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ProjectForm, InitialProjectData } from "@/components/admin/project-form";

export const dynamic = "force-dynamic";

interface EditProjectPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProjectPage({ params }: EditProjectPageProps) {
  const { id } = await params;

  let project: InitialProjectData | null = null;
  try {
    const dbProj = await prisma.project.findUnique({
      where: { id },
      include: {
        images: { orderBy: { sortOrder: "asc" } },
        categories: { include: { category: true } },
        services: { include: { service: true } },
      },
    });
    if (dbProj) {
      project = {
        ...dbProj,
        servicesProvided: Array.isArray(dbProj.servicesProvided)
          ? (dbProj.servicesProvided as string[])
          : [],
      };
    }
  } catch {}

  if (!project) {
    notFound();
  }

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
        badge="Edit Project"
        title={project.title || "Edit Project"}
        description="Update case study narrative, linked services, media gallery, or SEO metadata."
      />

      <ProjectForm
        initialProject={project}
        categories={categories}
        services={dbServices}
      />
    </div>
  );
}

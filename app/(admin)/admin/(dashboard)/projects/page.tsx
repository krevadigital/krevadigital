import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getAllProjects } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { ProjectsTableClient, AdminProjectRow } from "./projects-table-client";
import { Plus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  let projects: AdminProjectRow[] = [];

  try {
    const dbProjects = await prisma.project.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        images: true,
        categories: { include: { category: true } },
      },
    });
    projects = dbProjects.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      clientName: p.clientName,
      year: p.year,
      featured: p.featured,
      status: p.status,
      images: p.images,
      categories: p.categories,
    }));
  } catch {
    const fallback = await getAllProjects();
    projects = fallback.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      clientName: p.clientName,
      year: p.year,
      featured: true,
      status: "PUBLISHED",
      coverImage: p.coverImage,
      images: p.images,
      categories: p.categories.map((c) => ({ category: c })),
    }));
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Portfolio CMS"
        title="Projects & Case Studies"
        description="Manage portfolio items, case study narratives, galleries, and SEO metadata."
        action={
          <Link href="/admin/projects/new" className="w-full sm:w-auto">
            <Button variant="primary" size="default" className="w-full sm:w-auto gap-2">
              <Plus className="w-4 h-4" />
              <span>Add Project</span>
            </Button>
          </Link>
        }
      />

      <ProjectsTableClient initialProjects={projects} />
    </div>
  );
}

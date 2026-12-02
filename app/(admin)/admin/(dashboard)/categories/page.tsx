import React from "react";
import { prisma } from "@/lib/prisma";
import { getCategories } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  CategoryManagerClient,
  AdminCategoryItem,
} from "./category-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  let categories: AdminCategoryItem[] = [];
  try {
    const dbCategories = await prisma.category.findMany({
      orderBy: { sortOrder: "asc" },
      include: {
        _count: {
          select: { projects: true },
        },
      },
    });
    categories = dbCategories;
  } catch {
    categories = (await getCategories()).map((c, idx) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      description: c.description,
      sortOrder: idx + 1,
      _count: { projects: 1 },
    }));
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Portfolio Taxonomy"
        title="Categories Manager"
        description="Manage portfolio filter categories and indexable category pages. Deletion is blocked if linked to active projects."
      />

      <CategoryManagerClient initialCategories={categories} />
    </div>
  );
}

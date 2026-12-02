"use server";

import { prisma } from "@/lib/prisma";
import { requireAdminAuth, logAdminActivity } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function createCategory(data: {
  name: string;
  slug: string;
  description?: string;
  metaTitle?: string;
  metaDescription?: string;
  coverImage?: string;
  sortOrder?: number;
}) {
  const admin = await requireAdminAuth();

  const formattedSlug =
    data.slug?.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") ||
    data.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const category = await prisma.category.create({
    data: {
      name: data.name.trim(),
      slug: formattedSlug,
      description: data.description?.trim() || null,
      metaTitle: data.metaTitle?.trim() || null,
      metaDescription: data.metaDescription?.trim() || null,
      coverImage: data.coverImage || null,
      sortOrder: data.sortOrder || 0,
    },
  });

  await logAdminActivity(
    "CATEGORY_CREATED",
    "Category",
    category.id,
    { name: category.name, slug: category.slug }
  );

  revalidatePath("/portfolio");
  revalidatePath("/admin/categories");
  return { success: true, category };
}

export async function updateCategory(
  id: string,
  data: {
    name: string;
    slug: string;
    description?: string;
    metaTitle?: string;
    metaDescription?: string;
    coverImage?: string;
    sortOrder?: number;
  }
) {
  const admin = await requireAdminAuth();

  const category = await prisma.category.update({
    where: { id },
    data: {
      name: data.name.trim(),
      slug: data.slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      description: data.description?.trim() || null,
      metaTitle: data.metaTitle?.trim() || null,
      metaDescription: data.metaDescription?.trim() || null,
      coverImage: data.coverImage || null,
      sortOrder: data.sortOrder || 0,
    },
  });

  await logAdminActivity(
    "CATEGORY_UPDATED",
    "Category",
    category.id,
    { name: category.name }
  );

  revalidatePath("/portfolio");
  revalidatePath("/admin/categories");
  return { success: true, category };
}

export async function deleteCategory(id: string) {
  const admin = await requireAdminAuth();

  // Safeguard: Check if category is currently assigned to any projects
  const linkedCount = await prisma.projectCategory.count({
    where: { categoryId: id },
  });

  if (linkedCount > 0) {
    throw new Error(
      `Cannot delete category: it is currently assigned to ${linkedCount} project(s). Please reassign those projects before deleting.`
    );
  }

  const category = await prisma.category.delete({
    where: { id },
  });

  await logAdminActivity(
    "CATEGORY_DELETED",
    "Category",
    category.id,
    { name: category.name }
  );

  revalidatePath("/portfolio");
  revalidatePath("/admin/categories");
  return { success: true };
}

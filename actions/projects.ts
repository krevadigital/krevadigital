"use server";

import { prisma } from "@/lib/prisma";
import { requireAdminAuth, logAdminActivity } from "@/lib/auth";
import { ContentStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";

export interface ProjectFormData {
  title: string;
  slug?: string;
  clientName: string;
  year: string;
  shortDescription: string;
  description?: string;
  challenge?: string;
  solution?: string;
  result?: string;
  serviceIds: string[];
  servicesProvided?: string[];
  projectUrl?: string;
  featured?: boolean;
  sortOrder?: number;
  status: ContentStatus;
  categoryIds: string[];
  images: {
    url: string;
    alt: string;
    isCover: boolean;
    sortOrder: number;
  }[];
  metaTitle?: string;
  metaDescription?: string;
  ogImage?: string;
  canonicalUrl?: string;
  noindex?: boolean;
}

async function resolveSelectedServices(
  serviceIds: string[],
  fallbackNames: string[] = []
) {
  const uniqueIds = Array.from(new Set(serviceIds.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return {
      ids: [] as string[],
      titles: fallbackNames,
      slugs: [] as string[],
    };
  }
  const rows = await prisma.service.findMany({
    where: { id: { in: uniqueIds } },
    orderBy: { sortOrder: "asc" },
    select: { id: true, title: true, slug: true },
  });
  return {
    ids: rows.map((r) => r.id),
    titles: rows.map((r) => r.title),
    slugs: rows.map((r) => r.slug),
  };
}

function revalidateProjectConsumers(projectSlug: string, serviceSlugs: string[]) {
  revalidatePath("/");
  revalidatePath("/portfolio");
  revalidatePath(`/portfolio/${projectSlug}`);
  revalidatePath("/services");
  for (const sSlug of serviceSlugs) {
    revalidatePath(`/services/${sSlug}`);
  }
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin");
  revalidatePath("/admin/projects");
  revalidatePath("/admin/services");
}

export async function createProject(data: ProjectFormData) {
  await requireAdminAuth();

  const slug =
    data.slug?.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") ||
    data.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const resolvedServices = await resolveSelectedServices(
    data.serviceIds || [],
    data.servicesProvided || []
  );

  const project = await prisma.project.create({
    data: {
      title: data.title.trim(),
      slug,
      clientName: data.clientName.trim(),
      year: data.year.trim(),
      shortDescription: data.shortDescription.trim(),
      description: data.description?.trim() || null,
      challenge: data.challenge?.trim() || null,
      solution: data.solution?.trim() || null,
      result: data.result?.trim() || null,
      servicesProvided: resolvedServices.titles,
      projectUrl: data.projectUrl?.trim() || null,
      featured: data.featured ?? false,
      sortOrder: data.sortOrder ?? 0,
      status: data.status ?? ContentStatus.DRAFT,
      metaTitle: data.metaTitle?.trim() || null,
      metaDescription: data.metaDescription?.trim() || null,
      ogImage: data.ogImage || null,
      canonicalUrl: data.canonicalUrl?.trim() || null,
      noindex: data.noindex ?? false,
      images: {
        create: data.images.map((img, idx) => ({
          url: img.url,
          alt: img.alt || data.title,
          isCover: img.isCover ?? idx === 0,
          sortOrder: img.sortOrder ?? idx,
        })),
      },
      categories: {
        create: data.categoryIds.map((catId) => ({
          categoryId: catId,
        })),
      },
      services: {
        create: resolvedServices.ids.map((serviceId) => ({
          serviceId,
        })),
      },
    },
  });

  await logAdminActivity("PROJECT_CREATED", "Project", project.id, {
    title: project.title,
    slug: project.slug,
    serviceCount: resolvedServices.ids.length,
  });

  revalidateProjectConsumers(project.slug, resolvedServices.slugs);
  return { success: true, project };
}

export async function updateProject(id: string, data: ProjectFormData) {
  await requireAdminAuth();

  const slug =
    data.slug?.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") ||
    data.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const resolvedServices = await resolveSelectedServices(
    data.serviceIds || [],
    data.servicesProvided || []
  );

  const previousLinks = await prisma.projectService.findMany({
    where: { projectId: id },
    include: { service: { select: { slug: true } } },
  });

  // Delete existing categories, services, and images to cleanly recreate
  await prisma.projectCategory.deleteMany({ where: { projectId: id } });
  await prisma.projectService.deleteMany({ where: { projectId: id } });
  await prisma.projectImage.deleteMany({ where: { projectId: id } });

  const project = await prisma.project.update({
    where: { id },
    data: {
      title: data.title.trim(),
      slug,
      clientName: data.clientName.trim(),
      year: data.year.trim(),
      shortDescription: data.shortDescription.trim(),
      description: data.description?.trim() || null,
      challenge: data.challenge?.trim() || null,
      solution: data.solution?.trim() || null,
      result: data.result?.trim() || null,
      servicesProvided: resolvedServices.titles,
      projectUrl: data.projectUrl?.trim() || null,
      featured: data.featured ?? false,
      sortOrder: data.sortOrder ?? 0,
      status: data.status,
      metaTitle: data.metaTitle?.trim() || null,
      metaDescription: data.metaDescription?.trim() || null,
      ogImage: data.ogImage || null,
      canonicalUrl: data.canonicalUrl?.trim() || null,
      noindex: data.noindex ?? false,
      images: {
        create: data.images.map((img, idx) => ({
          url: img.url,
          alt: img.alt || data.title,
          isCover: img.isCover ?? idx === 0,
          sortOrder: img.sortOrder ?? idx,
        })),
      },
      categories: {
        create: data.categoryIds.map((catId) => ({
          categoryId: catId,
        })),
      },
      services: {
        create: resolvedServices.ids.map((serviceId) => ({
          serviceId,
        })),
      },
    },
  });

  await logAdminActivity("PROJECT_UPDATED", "Project", project.id, {
    title: project.title,
    serviceCount: resolvedServices.ids.length,
  });

  const allAffectedServiceSlugs = Array.from(
    new Set([
      ...previousLinks.map((l) => l.service.slug),
      ...resolvedServices.slugs,
    ])
  );
  revalidateProjectConsumers(project.slug, allAffectedServiceSlugs);
  return { success: true, project };
}

export async function deleteProject(id: string) {
  await requireAdminAuth();

  const links = await prisma.projectService.findMany({
    where: { projectId: id },
    include: { service: { select: { slug: true } } },
  });

  const project = await prisma.project.delete({
    where: { id },
  });

  await logAdminActivity("PROJECT_DELETED", "Project", project.id, {
    title: project.title,
  });

  revalidateProjectConsumers(
    project.slug,
    links.map((l) => l.service.slug)
  );
  return { success: true };
}

export async function toggleProjectFeatured(id: string, current: boolean) {
  await requireAdminAuth();

  const project = await prisma.project.update({
    where: { id },
    data: { featured: !current },
  });

  await logAdminActivity("PROJECT_FEATURE_TOGGLED", "Project", id, {
    featured: !current,
  });

  revalidatePath("/");
  revalidatePath("/portfolio");
  revalidatePath("/admin/projects");
  return { success: true, featured: project.featured };
}

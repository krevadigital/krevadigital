"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ContentStatus, HireRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdminAuth, logAdminActivity } from "@/lib/auth";
import { defaultHireRoleForService } from "@/lib/service-icons";

const faqItemSchema = z.object({
  question: z.string().trim().min(1),
  answer: z.string().trim().min(1),
});

const servicePayloadSchema = z.object({
  title: z.string().trim().min(2, "Service title must be at least 2 characters"),
  slug: z.string().trim().optional(),
  shortDescription: z
    .string()
    .trim()
    .min(10, "Short description must be at least 10 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Full description must be at least 10 characters"),
  deliverables: z.array(z.string().trim().min(1)).default([]),
  faqs: z.array(faqItemSchema).default([]),
  icon: z.string().trim().nullable().optional(),
  imageUrl: z.string().trim().nullable().optional(),
  hireRole: z.nativeEnum(HireRole).optional(),
  hireLabel: z.string().trim().nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).default(0),
  status: z.nativeEnum(ContentStatus).default(ContentStatus.PUBLISHED),
  metaTitle: z.string().trim().nullable().optional(),
  metaDescription: z.string().trim().nullable().optional(),
});

export type ServiceFormPayload = z.infer<typeof servicePayloadSchema>;

function slugifyServiceTitle(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function doesProjectMatchService(
  servicesProvided: unknown,
  serviceTitle: string,
  serviceSlug: string
): boolean {
  if (!Array.isArray(servicesProvided)) return false;
  const titleLower = serviceTitle.toLowerCase();
  const slugLower = serviceSlug.toLowerCase();
  const firstWord = titleLower.split(" ")[0];

  return servicesProvided.some((item) => {
    if (typeof item !== "string") return false;
    const itemLower = item.toLowerCase();
    return (
      itemLower === titleLower ||
      itemLower === slugLower ||
      titleLower.includes(itemLower) ||
      (firstWord.length > 3 && itemLower.includes(firstWord))
    );
  });
}

function revalidateAllServiceConsumers(slugs: string[] = []) {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/services");
  revalidatePath("/portfolio");
  revalidatePath("/contact");
  revalidatePath("/sitemap.xml");
  revalidatePath("/admin");
  revalidatePath("/admin/services");
  revalidatePath("/admin/projects");
  for (const s of slugs) {
    if (s) {
      revalidatePath(`/services/${s}`);
    }
  }
}

export async function createService(data: ServiceFormPayload) {
  await requireAdminAuth();

  const parsed = servicePayloadSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid service data");
  }

  const input = parsed.data;
  const cleanSlug =
    slugifyServiceTitle(input.slug || "") || slugifyServiceTitle(input.title);
  if (!cleanSlug) {
    throw new Error("A valid URL slug could not be derived from the title.");
  }

  const existing = await prisma.service.findUnique({ where: { slug: cleanSlug } });
  if (existing) {
    throw new Error(`A service with slug "/services/${cleanSlug}" already exists.`);
  }

  const maxSort = await prisma.service.aggregate({
    _max: { sortOrder: true },
  });
  const nextOrder =
    input.sortOrder > 0 ? input.sortOrder : (maxSort._max.sortOrder ?? 0) + 1;

  const resolvedHireRole =
    input.hireRole ?? defaultHireRoleForService(input.title, cleanSlug);

  const created = await prisma.service.create({
    data: {
      title: input.title,
      slug: cleanSlug,
      shortDescription: input.shortDescription,
      description: input.description,
      deliverables: input.deliverables,
      faqs: input.faqs,
      icon: input.icon || "Layers",
      imageUrl: input.imageUrl || null,
      hireRole: resolvedHireRole,
      hireLabel:
        resolvedHireRole === HireRole.NONE ? null : input.hireLabel || null,
      sortOrder: nextOrder,
      status: input.status,
      metaTitle: input.metaTitle || `${input.title} | Kreva Digital`,
      metaDescription: input.metaDescription || input.shortDescription,
    },
  });

  await logAdminActivity("SERVICE_CREATED", "Service", created.id, {
    title: created.title,
    slug: created.slug,
  });

  revalidateAllServiceConsumers([created.slug]);
  return { success: true, service: created };
}

export async function updateService(id: string, data: ServiceFormPayload) {
  await requireAdminAuth();

  const existing = await prisma.service.findUnique({ where: { id } });
  if (!existing) {
    throw new Error("Service not found.");
  }

  const parsed = servicePayloadSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid service data");
  }

  const input = parsed.data;
  const cleanSlug =
    slugifyServiceTitle(input.slug || "") || slugifyServiceTitle(input.title);
  if (!cleanSlug) {
    throw new Error("A valid URL slug is required.");
  }

  if (cleanSlug !== existing.slug) {
    const conflict = await prisma.service.findUnique({
      where: { slug: cleanSlug },
    });
    if (conflict && conflict.id !== id) {
      throw new Error(`Slug "/services/${cleanSlug}" is already in use.`);
    }
  }

  const resolvedHireRole =
    input.hireRole ?? defaultHireRoleForService(input.title, cleanSlug);

  const updated = await prisma.service.update({
    where: { id },
    data: {
      title: input.title,
      slug: cleanSlug,
      shortDescription: input.shortDescription,
      description: input.description,
      deliverables: input.deliverables,
      faqs: input.faqs,
      icon: input.icon || existing.icon || "Layers",
      imageUrl: input.imageUrl ?? null,
      hireRole: resolvedHireRole,
      hireLabel:
        resolvedHireRole === HireRole.NONE ? null : input.hireLabel || null,
      sortOrder: input.sortOrder,
      status: input.status,
      metaTitle: input.metaTitle || null,
      metaDescription: input.metaDescription || null,
    },
  });

  // Save a 301 redirect if slug changed, updating any chained redirects cleanly
  if (existing.slug !== cleanSlug) {
    const oldPath = `/services/${existing.slug}`;
    const newPath = `/services/${cleanSlug}`;

    await prisma.urlRedirect.deleteMany({
      where: { fromPath: newPath },
    });
    await prisma.urlRedirect.updateMany({
      where: { toPath: oldPath },
      data: { toPath: newPath },
    });
    await prisma.urlRedirect.upsert({
      where: { fromPath: oldPath },
      update: { toPath: newPath, statusCode: 301 },
      create: {
        fromPath: oldPath,
        toPath: newPath,
        statusCode: 301,
        entityType: "Service",
      },
    });
  }

  // Keep existing project service labels synchronized when a service is renamed
  if (existing.title !== updated.title) {
    const projects = await prisma.project.findMany({
      include: { services: { select: { serviceId: true } } },
    });
    for (const project of projects) {
      const hasRelation = project.services.some((ps) => ps.serviceId === id);
      const list = Array.isArray(project.servicesProvided)
        ? (project.servicesProvided as string[])
        : [];
      let changed = false;
      const nextList = list.map((entry) => {
        if (
          entry.toLowerCase() === existing.title.toLowerCase() ||
          entry.toLowerCase() === existing.slug.toLowerCase()
        ) {
          changed = true;
          return updated.title;
        }
        return entry;
      });
      if (hasRelation && !nextList.includes(updated.title)) {
        nextList.push(updated.title);
        changed = true;
      }
      if (changed) {
        await prisma.project.update({
          where: { id: project.id },
          data: { servicesProvided: Array.from(new Set(nextList)) },
        });
        revalidatePath(`/portfolio/${project.slug}`);
      }
    }
  }

  await logAdminActivity("SERVICE_UPDATED", "Service", updated.id, {
    title: updated.title,
    slug: updated.slug,
    slugChanged: existing.slug !== cleanSlug,
  });

  revalidateAllServiceConsumers([existing.slug, cleanSlug]);
  return { success: true, service: updated, slugChanged: existing.slug !== cleanSlug };
}

export async function reorderServices(orderedIds: string[]) {
  await requireAdminAuth();

  await prisma.$transaction(
    orderedIds.map((id, idx) =>
      prisma.service.update({
        where: { id },
        data: { sortOrder: idx + 1 },
      })
    )
  );

  await logAdminActivity("SERVICES_REORDERED", "Service", undefined, {
    orderedIds,
  });

  revalidateAllServiceConsumers();
  return { success: true };
}

export async function toggleServiceStatus(id: string, status: ContentStatus) {
  await requireAdminAuth();

  const updated = await prisma.service.update({
    where: { id },
    data: { status },
  });

  await logAdminActivity("SERVICE_STATUS_UPDATED", "Service", id, {
    title: updated.title,
    status,
  });

  revalidateAllServiceConsumers([updated.slug]);
  return { success: true, service: updated };
}

export async function deleteOrArchiveService(
  id: string,
  options: {
    mode: "delete" | "archive" | "reassign_and_delete";
    targetServiceId?: string;
  }
) {
  await requireAdminAuth();

  const existing = await prisma.service.findUnique({
    where: { id },
    include: { projects: { select: { projectId: true } } },
  });
  if (!existing) {
    throw new Error("Service not found.");
  }

  const relationIds = new Set(existing.projects.map((p) => p.projectId));
  const allProjects = await prisma.project.findMany({
    select: { id: true, title: true, slug: true, servicesProvided: true },
  });
  const linkedProjects = allProjects.filter(
    (p) =>
      relationIds.has(p.id) ||
      doesProjectMatchService(p.servicesProvided, existing.title, existing.slug)
  );

  if (options.mode === "archive") {
    const archived = await prisma.service.update({
      where: { id },
      data: { status: ContentStatus.ARCHIVED },
    });
    await logAdminActivity("SERVICE_ARCHIVED", "Service", id, {
      title: archived.title,
      linkedProjects: linkedProjects.length,
    });
    revalidateAllServiceConsumers([existing.slug]);
    return { success: true, action: "archived" as const };
  }

  if (options.mode === "delete" && linkedProjects.length > 0) {
    return {
      success: false,
      blocked: true,
      linkedCount: linkedProjects.length,
      linkedTitles: linkedProjects.map((p) => p.title),
      message: `${linkedProjects.length} project(s) reference this service. Archive it or reassign those projects to another service first.`,
    };
  }

  if (options.mode === "reassign_and_delete") {
    if (!options.targetServiceId || options.targetServiceId === id) {
      throw new Error("Please select a different target service to reassign projects to.");
    }
    const targetService = await prisma.service.findUnique({
      where: { id: options.targetServiceId },
    });
    if (!targetService) {
      throw new Error("Target service not found.");
    }

    for (const proj of linkedProjects) {
      await prisma.projectService.upsert({
        where: {
          projectId_serviceId: {
            projectId: proj.id,
            serviceId: targetService.id,
          },
        },
        update: {},
        create: {
          projectId: proj.id,
          serviceId: targetService.id,
        },
      });

      const currentList = Array.isArray(proj.servicesProvided)
        ? (proj.servicesProvided as string[])
        : [];
      const reassigned = currentList.map((entry) => {
        const lower = entry.toLowerCase();
        if (
          lower === existing.title.toLowerCase() ||
          lower === existing.slug.toLowerCase() ||
          existing.title.toLowerCase().includes(lower)
        ) {
          return targetService.title;
        }
        return entry;
      });
      if (!reassigned.includes(targetService.title)) {
        reassigned.push(targetService.title);
      }

      await prisma.project.update({
        where: { id: proj.id },
        data: { servicesProvided: Array.from(new Set(reassigned)) },
      });
      revalidatePath(`/portfolio/${proj.slug}`);
    }

    await prisma.projectService.deleteMany({
      where: { serviceId: id },
    });

    // Redirect deleted service URL to the replacement service
    await prisma.urlRedirect.upsert({
      where: { fromPath: `/services/${existing.slug}` },
      update: { toPath: `/services/${targetService.slug}`, statusCode: 301 },
      create: {
        fromPath: `/services/${existing.slug}`,
        toPath: `/services/${targetService.slug}`,
        statusCode: 301,
        entityType: "Service",
      },
    });
    revalidatePath(`/services/${targetService.slug}`);
  }

  await prisma.service.delete({ where: { id } });

  await logAdminActivity("SERVICE_DELETED", "Service", id, {
    title: existing.title,
    slug: existing.slug,
    reassignedTo: options.targetServiceId || null,
    linkedProjectsCount: linkedProjects.length,
  });

  revalidateAllServiceConsumers([existing.slug]);
  return { success: true, action: "deleted" as const };
}

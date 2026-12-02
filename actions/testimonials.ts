"use server";

import { prisma } from "@/lib/prisma";
import { requireAdminAuth, logAdminActivity } from "@/lib/auth";
import { ContentStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";

export async function createTestimonial(data: {
  clientName: string;
  clientRole: string;
  company: string;
  clientPhoto?: string | null;
  photoAlt?: string | null;
  quote: string;
  rating?: number | null;
  featured?: boolean;
  status?: ContentStatus;
  sortOrder?: number;
}) {
  await requireAdminAuth();

  const maxSort = await prisma.testimonial.aggregate({
    _max: { sortOrder: true },
  });

  const testimonial = await prisma.testimonial.create({
    data: {
      clientName: data.clientName.trim(),
      clientRole: data.clientRole.trim(),
      company: data.company.trim(),
      clientPhoto: data.clientPhoto?.trim() || null,
      photoAlt: data.photoAlt?.trim() || null,
      quote: data.quote.trim(),
      rating: data.rating === null ? null : (data.rating ?? 5),
      featured: data.featured ?? false,
      status: data.status ?? ContentStatus.PUBLISHED,
      sortOrder:
        typeof data.sortOrder === "number" && data.sortOrder > 0
          ? data.sortOrder
          : (maxSort._max.sortOrder ?? 0) + 1,
    },
  });

  await logAdminActivity("TESTIMONIAL_CREATED", "Testimonial", testimonial.id, {
    clientName: testimonial.clientName,
    company: testimonial.company,
  });

  revalidatePath("/");
  revalidatePath("/admin/testimonials");
  return { success: true, testimonial };
}

export async function updateTestimonial(
  id: string,
  data: {
    clientName: string;
    clientRole: string;
    company: string;
    clientPhoto?: string | null;
    photoAlt?: string | null;
    quote: string;
    rating?: number | null;
    featured?: boolean;
    status?: ContentStatus;
    sortOrder?: number;
  }
) {
  await requireAdminAuth();

  const testimonial = await prisma.testimonial.update({
    where: { id },
    data: {
      clientName: data.clientName.trim(),
      clientRole: data.clientRole.trim(),
      company: data.company.trim(),
      clientPhoto: data.clientPhoto?.trim() || null,
      photoAlt: data.photoAlt?.trim() || null,
      quote: data.quote.trim(),
      rating: data.rating === null ? null : (data.rating ?? 5),
      featured: data.featured ?? false,
      status: data.status ?? ContentStatus.PUBLISHED,
      sortOrder: data.sortOrder ?? 0,
    },
  });

  await logAdminActivity("TESTIMONIAL_UPDATED", "Testimonial", id, {
    clientName: testimonial.clientName,
  });

  revalidatePath("/");
  revalidatePath("/admin/testimonials");
  return { success: true, testimonial };
}

export async function toggleTestimonialStatus(
  id: string,
  status: ContentStatus
) {
  await requireAdminAuth();

  const testimonial = await prisma.testimonial.update({
    where: { id },
    data: { status },
  });

  await logAdminActivity("TESTIMONIAL_STATUS_UPDATED", "Testimonial", id, {
    clientName: testimonial.clientName,
    status,
  });

  revalidatePath("/");
  revalidatePath("/admin/testimonials");
  return { success: true, testimonial };
}

export async function reorderTestimonials(orderedIds: string[]) {
  await requireAdminAuth();

  await prisma.$transaction(
    orderedIds.map((id, idx) =>
      prisma.testimonial.update({
        where: { id },
        data: { sortOrder: idx + 1 },
      })
    )
  );

  await logAdminActivity("TESTIMONIALS_REORDERED", "Testimonial", undefined, {
    orderedIds,
  });

  revalidatePath("/");
  revalidatePath("/admin/testimonials");
  return { success: true };
}

export async function deleteTestimonial(id: string) {
  await requireAdminAuth();

  const testimonial = await prisma.testimonial.delete({
    where: { id },
  });

  await logAdminActivity("TESTIMONIAL_DELETED", "Testimonial", id, {
    clientName: testimonial.clientName,
  });

  revalidatePath("/");
  revalidatePath("/admin/testimonials");
  return { success: true };
}

"use server";

import { prisma } from "@/lib/prisma";
import { requireAdminAuth, logAdminActivity } from "@/lib/auth";
import { ContentStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";

export interface ClientFormPayload {
  name: string;
  logoUrl: string;
  logoAlt?: string | null;
  websiteUrl?: string | null;
  location?: string | null;
  status?: ContentStatus;
  sortOrder?: number;
}

export async function createClient(data: ClientFormPayload) {
  await requireAdminAuth();

  if (!data.name.trim() || !data.logoUrl.trim()) {
    throw new Error("Client name and logo image URL are required.");
  }

  const maxSort = await prisma.client.aggregate({
    _max: { sortOrder: true },
  });

  const client = await prisma.client.create({
    data: {
      name: data.name.trim(),
      logoUrl: data.logoUrl.trim(),
      logoAlt: data.logoAlt?.trim() || `${data.name.trim()} logo`,
      websiteUrl: data.websiteUrl?.trim() || null,
      location: data.location?.trim() || null,
      status: data.status ?? ContentStatus.PUBLISHED,
      sortOrder:
        typeof data.sortOrder === "number" && data.sortOrder > 0
          ? data.sortOrder
          : (maxSort._max.sortOrder ?? 0) + 1,
    },
  });

  await logAdminActivity("CLIENT_CREATED", "Client", client.id, {
    name: client.name,
  });

  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/admin/clients");
  return { success: true, client };
}

export async function updateClient(id: string, data: ClientFormPayload) {
  await requireAdminAuth();

  if (!data.name.trim() || !data.logoUrl.trim()) {
    throw new Error("Client name and logo image URL are required.");
  }

  const client = await prisma.client.update({
    where: { id },
    data: {
      name: data.name.trim(),
      logoUrl: data.logoUrl.trim(),
      logoAlt: data.logoAlt?.trim() || `${data.name.trim()} logo`,
      websiteUrl: data.websiteUrl?.trim() || null,
      location: data.location?.trim() || null,
      status: data.status ?? ContentStatus.PUBLISHED,
      sortOrder: data.sortOrder ?? 0,
    },
  });

  await logAdminActivity("CLIENT_UPDATED", "Client", client.id, {
    name: client.name,
  });

  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/admin/clients");
  return { success: true, client };
}

export async function toggleClientStatus(id: string, status: ContentStatus) {
  await requireAdminAuth();

  const client = await prisma.client.update({
    where: { id },
    data: { status },
  });

  await logAdminActivity("CLIENT_STATUS_UPDATED", "Client", id, {
    name: client.name,
    status,
  });

  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/admin/clients");
  return { success: true, client };
}

export async function reorderClients(orderedIds: string[]) {
  await requireAdminAuth();

  await prisma.$transaction(
    orderedIds.map((id, idx) =>
      prisma.client.update({
        where: { id },
        data: { sortOrder: idx + 1 },
      })
    )
  );

  await logAdminActivity("CLIENTS_REORDERED", "Client", undefined, {
    orderedIds,
  });

  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/admin/clients");
  return { success: true };
}

export async function deleteClient(id: string) {
  await requireAdminAuth();

  const client = await prisma.client.delete({
    where: { id },
  });

  await logAdminActivity("CLIENT_DELETED", "Client", id, {
    name: client.name,
  });

  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/admin/clients");
  return { success: true };
}

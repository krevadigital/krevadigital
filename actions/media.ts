"use server";

import { prisma } from "@/lib/prisma";
import { requireAdminAuth, logAdminActivity } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function getMediaAssets() {
  try {
    const assets = await prisma.mediaAsset.findMany({
      orderBy: { createdAt: "desc" },
    });
    return assets;
  } catch {
    return [];
  }
}

export async function saveMediaAsset(data: {
  url: string;
  publicId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  width?: number;
  height?: number;
  altText?: string;
}) {
  const admin = await requireAdminAuth();

  const asset = await prisma.mediaAsset.create({
    data: {
      url: data.url,
      publicId: data.publicId,
      fileName: data.fileName,
      fileType: data.fileType,
      fileSize: data.fileSize,
      width: data.width || null,
      height: data.height || null,
      altText: data.altText || data.fileName,
    },
  });

  await logAdminActivity("MEDIA_UPLOADED", "MediaAsset", asset.id, {
    fileName: asset.fileName,
    url: asset.url,
  });

  revalidatePath("/admin/media");
  return { success: true, asset };
}

export async function deleteMediaAsset(id: string) {
  const admin = await requireAdminAuth();

  const asset = await prisma.mediaAsset.delete({
    where: { id },
  });

  await logAdminActivity("MEDIA_DELETED", "MediaAsset", id, {
    fileName: asset.fileName,
  });

  revalidatePath("/admin/media");
  return { success: true };
}

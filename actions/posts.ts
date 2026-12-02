"use server";

import { prisma } from "@/lib/prisma";
import { requireAdminAuth, logAdminActivity } from "@/lib/auth";
import { ContentStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";

export async function createPost(data: {
  title: string;
  slug?: string;
  excerpt: string;
  content: string;
  coverImage?: string;
  authorName?: string;
  authorRole?: string;
  status: ContentStatus;
  tagNames: string[];
  metaTitle?: string;
  metaDescription?: string;
}) {
  const admin = await requireAdminAuth();

  const slug =
    data.slug?.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") ||
    data.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");

  const post = await prisma.post.create({
    data: {
      title: data.title.trim(),
      slug,
      excerpt: data.excerpt.trim(),
      content: data.content,
      coverImage: data.coverImage || null,
      authorName: data.authorName || admin.name || "Studio Editorial",
      authorRole: data.authorRole || "Director",
      status: data.status,
      publishedAt: data.status === ContentStatus.PUBLISHED ? new Date() : null,
      metaTitle: data.metaTitle?.trim() || null,
      metaDescription: data.metaDescription?.trim() || null,
    },
  });

  // Link tags
  for (const tagName of data.tagNames) {
    const tagSlug = tagName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const tag = await prisma.tag.upsert({
      where: { slug: tagSlug },
      update: { name: tagName },
      create: { name: tagName, slug: tagSlug },
    });

    await prisma.postTag.create({
      data: {
        postId: post.id,
        tagId: tag.id,
      },
    });
  }

  await logAdminActivity("POST_CREATED", "Post", post.id, {
    title: post.title,
    slug: post.slug,
  });

  revalidatePath("/blog");
  revalidatePath(`/blog/${post.slug}`);
  revalidatePath("/admin/blog");
  return { success: true, post };
}

export async function updatePost(
  id: string,
  data: {
    title: string;
    slug?: string;
    excerpt: string;
    content: string;
    coverImage?: string;
    authorName?: string;
    authorRole?: string;
    status: ContentStatus;
    tagNames: string[];
    metaTitle?: string;
    metaDescription?: string;
  }
) {
  const admin = await requireAdminAuth();

  const slug =
    data.slug?.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") ||
    data.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");

  await prisma.postTag.deleteMany({ where: { postId: id } });

  const post = await prisma.post.update({
    where: { id },
    data: {
      title: data.title.trim(),
      slug,
      excerpt: data.excerpt.trim(),
      content: data.content,
      coverImage: data.coverImage || null,
      authorName: data.authorName || "Studio Editorial",
      authorRole: data.authorRole || "Director",
      status: data.status,
      publishedAt: data.status === ContentStatus.PUBLISHED ? new Date() : null,
      metaTitle: data.metaTitle?.trim() || null,
      metaDescription: data.metaDescription?.trim() || null,
    },
  });

  for (const tagName of data.tagNames) {
    const tagSlug = tagName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const tag = await prisma.tag.upsert({
      where: { slug: tagSlug },
      update: { name: tagName },
      create: { name: tagName, slug: tagSlug },
    });

    await prisma.postTag.create({
      data: {
        postId: post.id,
        tagId: tag.id,
      },
    });
  }

  await logAdminActivity("POST_UPDATED", "Post", post.id, {
    title: post.title,
  });

  revalidatePath("/blog");
  revalidatePath(`/blog/${post.slug}`);
  revalidatePath("/admin/blog");
  return { success: true, post };
}

export async function deletePost(id: string) {
  const admin = await requireAdminAuth();

  const post = await prisma.post.delete({
    where: { id },
  });

  await logAdminActivity("POST_DELETED", "Post", post.id, {
    title: post.title,
  });

  revalidatePath("/blog");
  revalidatePath("/admin/blog");
  return { success: true };
}

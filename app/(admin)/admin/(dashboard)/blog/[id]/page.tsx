import React from "react";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAllPosts } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { PostForm, InitialPostData } from "@/components/admin/post-form";

export const dynamic = "force-dynamic";

interface EditPostPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditPostPage({ params }: EditPostPageProps) {
  const { id } = await params;

  let post: InitialPostData | null = null;
  try {
    const dbPost = await prisma.post.findUnique({
      where: { id },
      include: {
        tags: { include: { tag: true } },
      },
    });
    if (dbPost) {
      post = dbPost;
    }
  } catch {}

  if (!post) {
    const all = await getAllPosts();
    const fallback = all.find((p) => p.id === id || p.slug === id);
    if (fallback) {
      post = {
        id: fallback.id,
        title: fallback.title,
        slug: fallback.slug,
        excerpt: fallback.excerpt,
        content: fallback.content,
        coverImage: fallback.coverImage,
        authorName: fallback.authorName,
        authorRole: fallback.authorRole,
        metaTitle: fallback.metaTitle,
        metaDescription: fallback.metaDescription,
        tags: fallback.tags,
      };
    }
  }

  if (!post) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Edit Article"
        title={post.title || "Edit Article"}
        description="Update article content, cover image, tags, and search metadata."
      />

      <PostForm initialPost={post} />
    </div>
  );
}

import React from "react";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getAllPosts } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Button } from "@/components/ui/button";
import { BlogTableClient, AdminPostRow } from "./blog-table-client";
import { Plus } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminBlogPage() {
  let posts: AdminPostRow[] = [];
  try {
    const dbPosts = await prisma.post.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        tags: { include: { tag: true } },
      },
    });
    posts = dbPosts.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      coverImage: p.coverImage,
      authorName: p.authorName,
      authorRole: p.authorRole,
      status: p.status,
      publishedAt: p.publishedAt,
      tags: p.tags,
    }));
  } catch {
    const raw = await getAllPosts();
    posts = raw.map((p) => ({
      id: p.id,
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      coverImage: p.coverImage,
      authorName: p.authorName,
      authorRole: p.authorRole,
      status: "PUBLISHED",
      publishedAt: p.publishedAt,
      tags: p.tags.map((t) => ({
        tag: { name: t, slug: t.toLowerCase().replace(/[^a-z0-9]+/g, "-") },
      })),
    }));
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Editorial CMS"
        title="Articles & Insights"
        description="Publish studio essays, typography deep-dives, and case studies to drive organic traffic."
        action={
          <Link href="/admin/blog/new" className="w-full sm:w-auto">
            <Button variant="primary" size="default" className="w-full sm:w-auto gap-2">
              <Plus className="w-4 h-4" />
              <span>Write Article</span>
            </Button>
          </Link>
        }
      />

      <BlogTableClient initialPosts={posts} />
    </div>
  );
}

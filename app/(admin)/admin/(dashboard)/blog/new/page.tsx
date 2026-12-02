import React from "react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { PostForm } from "@/components/admin/post-form";

export const dynamic = "force-dynamic";

export default function NewPostPage() {
  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="New Article"
        title="Compose Blog Article"
        description="Publish articles on branding, web engineering, and print design."
      />

      <PostForm />
    </div>
  );
}

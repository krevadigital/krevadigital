import React from "react";
import { getMediaAssets } from "@/actions/media";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { MediaLibraryClient } from "./media-library-client";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const assets = await getMediaAssets();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Asset Library"
        title="Media Library"
        description="Upload and organize high-resolution project photography and brand assets via Cloudinary."
      />

      <MediaLibraryClient initialAssets={assets} />
    </div>
  );
}

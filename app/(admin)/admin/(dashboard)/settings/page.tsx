import React from "react";
import { getSiteSettings } from "@/actions/settings";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { SettingsForm } from "@/components/admin/settings-form";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const settings = await getSiteSettings();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Configuration"
        title="Site Settings"
        description="Manage brand identity, contact channels, social links, default SEO metadata, and analytics."
      />

      <SettingsForm initialSettings={settings} />
    </div>
  );
}

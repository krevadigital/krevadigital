import React from "react";
import { getAdminServices } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ServicesManagerClient } from "./services-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminServicesPage() {
  const services = await getAdminServices();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Capabilities"
        title="Services & Offerings"
        description="Add, edit, reorder, archive, and configure Hire actions across every Kreva Digital service."
      />

      <ServicesManagerClient initialServices={services} />
    </div>
  );
}

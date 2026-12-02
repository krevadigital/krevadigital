import React from "react";
import { AdminRole } from "@prisma/client";
import { requireAdminAuth } from "@/lib/auth";
import { listAdmins } from "@/actions/admins";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminManagementClient } from "@/components/admin/admin-management-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Administrators | Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminManagementPage() {
  const currentAdmin = await requireAdminAuth([AdminRole.SUPER_ADMIN]);
  const admins = await listAdmins();

  return (
    <div className="space-y-6 sm:space-y-8">
      <AdminPageHeader
        badge="SUPER_ADMIN ONLY"
        title="Administrator Management"
        description="Manage authorized administrators, role permissions, account activation, invitations, and password resets."
      />

      <AdminManagementClient
        initialAdmins={admins}
        currentAdminId={currentAdmin.id}
      />
    </div>
  );
}

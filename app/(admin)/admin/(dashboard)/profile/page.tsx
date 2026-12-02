import React from "react";
import { AdminRole } from "@prisma/client";
import { requireAdminAuth } from "@/lib/auth";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminProfileClient } from "@/components/admin/admin-profile-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Profile & Security | Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminProfilePage() {
  const admin = await requireAdminAuth([
    AdminRole.SUPER_ADMIN,
    AdminRole.ADMIN,
  ]);

  return (
    <div className="space-y-6 sm:space-y-8">
      <AdminPageHeader
        badge={`ROLE: ${admin.role}`}
        title="Profile & Security"
        description="Manage your administrator profile picture, display details, and password."
      />

      <AdminProfileClient
        profile={{
          id: admin.id,
          name: admin.name,
          email: admin.email,
          role: admin.role,
          profileImage: admin.profileImage,
          emailVerified: admin.emailVerified,
          otpEnabled: admin.otpEnabled,
          createdAtIso: admin.createdAt.toISOString(),
          lastLoginAtIso: admin.lastLoginAt
            ? admin.lastLoginAt.toISOString()
            : null,
        }}
      />
    </div>
  );
}

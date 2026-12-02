import React from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import {
  getCurrentAdminUser,
  getCurrentClerkEmail,
  logSecurityEvent,
  verifyServerAdminGate,
} from "@/lib/auth";
import { AdminVerifyClient } from "@/components/admin/admin-verify-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Confirm Identity | Admin",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminVerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [{ userId }, resolvedParams] = await Promise.all([
    auth(),
    searchParams,
  ]);

  if (!userId) {
    redirect("/admin/login?reason=auth_required");
  }

  const admin = await getCurrentAdminUser();
  if (!admin) {
    const clerkEmail = (await getCurrentClerkEmail()) || `clerk:${userId}`;
    await logSecurityEvent({
      adminEmail: clerkEmail,
      action: "ADMIN_DENIED_ACCESS",
      entityId: userId,
      details: { reason: "not_in_admin_allowlist" },
    });
    redirect("/admin/access-denied");
  }

  const gateCheck = await verifyServerAdminGate(userId, admin.email);
  if (!gateCheck.ok) {
    redirect(`/admin/login?reason=${encodeURIComponent(gateCheck.reason)}`);
  }

  return (
    <AdminVerifyClient
      adminEmail={admin.email}
      nextUrl={resolvedParams.next}
    />
  );
}

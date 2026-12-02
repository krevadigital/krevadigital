import React from "react";
import { prisma } from "@/lib/prisma";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { EnquiriesTableClient, AdminEnquiryRow } from "./enquiries-table-client";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  let enquiries: AdminEnquiryRow[] = [];
  try {
    enquiries = await prisma.enquiry.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        notes: {
          orderBy: { createdAt: "desc" },
        },
      },
    });
  } catch {}

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Leads & Intake"
        title="Client Enquiries"
        description="Review incoming project briefs, update lead statuses, add internal notes, and export to CSV."
      />

      <EnquiriesTableClient initialEnquiries={enquiries} />
    </div>
  );
}

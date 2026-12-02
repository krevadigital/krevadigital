import React from "react";
import { prisma } from "@/lib/prisma";
import { getTestimonials } from "@/lib/data";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import {
  TestimonialManagerClient,
  AdminTestimonialRow,
} from "./testimonial-manager-client";

export const dynamic = "force-dynamic";

export default async function AdminTestimonialsPage() {
  let testimonials: AdminTestimonialRow[] = [];
  try {
    testimonials = await prisma.testimonial.findMany({
      orderBy: { sortOrder: "asc" },
    });
  } catch {
    testimonials = await getTestimonials();
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Social Proof"
        title="Testimonials & Reviews"
        description="Manage client quotes, ratings, and featured state displayed on the public website."
      />

      <TestimonialManagerClient initialTestimonials={testimonials} />
    </div>
  );
}

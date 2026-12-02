"use server";

import { prisma } from "@/lib/prisma";
import { requireAdminAuth, logAdminActivity } from "@/lib/auth";
import { enquirySchema, type EnquiryFormInput } from "@/lib/validations/enquiry";
import { sendEnquiryEmails } from "@/lib/email";
import { EnquiryStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";

export interface SubmitEnquiryResult {
  success: boolean;
  referenceNumber?: string;
  error?: string;
}

export async function submitEnquiry(
  data: EnquiryFormInput
): Promise<SubmitEnquiryResult> {
  // 1. Honeypot Bot Trap: If filled, silently acknowledge without saving
  if (data.website_hp && data.website_hp.length > 0) {
    return {
      success: true,
      referenceNumber: "KRV-TRAPPED-OK",
    };
  }

  // 2. Validate input schema
  const parsed = enquirySchema.safeParse(data);
  if (!parsed.success) {
    const firstIssue =
      parsed.error.issues?.[0]?.message || "Please check all required fields.";
    return {
      success: false,
      error: firstIssue,
    };
  }

  const {
    serviceType,
    hireType,
    budgetRange,
    timeline,
    description,
    name,
    email,
    phone,
    company,
    attachmentUrl,
  } = parsed.data;

  const normalizedHireType = hireType?.trim() || null;
  const normalizedBudget = budgetRange?.trim() || "Not specified";
  const normalizedTimeline = timeline?.trim() || "Not specified";

  // 3. Generate unique human-readable reference number e.g. KRV-2026-X8F2
  const year = new Date().getFullYear();
  const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  const referenceNumber = `KRV-${year}-${randomSuffix}`;

  // 4. Save to PostgreSQL
  try {
    await prisma.enquiry.create({
      data: {
        referenceNumber,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        company: company?.trim() || null,
        serviceType: serviceType.trim(),
        hireType: normalizedHireType,
        budgetRange: normalizedBudget,
        timeline: normalizedTimeline,
        description: description.trim(),
        attachmentUrl: attachmentUrl?.trim() || null,
        status: EnquiryStatus.NEW,
      },
    });
  } catch (err) {
    console.error("Database save failed for enquiry:", err);
    return {
      success: false,
      error:
        "We could not save your enquiry right now due to a database error. Please try again.",
    };
  }

  revalidatePath("/admin");
  revalidatePath("/admin/enquiries");

  // 5. Send Admin Notification & Customer Confirmation via Gmail SMTP
  const emailPayload = {
    referenceNumber,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    company: company?.trim() || null,
    serviceType: serviceType.trim(),
    hireType: normalizedHireType,
    budgetRange: normalizedBudget,
    timeline: normalizedTimeline,
    description: description.trim(),
    attachmentUrl: attachmentUrl?.trim() || null,
  };

  const emailResult = await sendEnquiryEmails(emailPayload);
  if (!emailResult.success) {
    return {
      success: false,
      referenceNumber,
      error:
        emailResult.error ||
        "Your enquiry was saved, but email confirmation could not be delivered. Please contact us directly.",
    };
  }

  return {
    success: true,
    referenceNumber,
  };
}

export async function updateEnquiryStatus(id: string, status: EnquiryStatus) {
  await requireAdminAuth();

  const enquiry = await prisma.enquiry.update({
    where: { id },
    data: { status },
  });

  await logAdminActivity("ENQUIRY_STATUS_UPDATED", "Enquiry", enquiry.id, {
    status,
    reference: enquiry.referenceNumber,
  });

  revalidatePath("/admin/enquiries");
  return { success: true, enquiry };
}

export async function addEnquiryNote(enquiryId: string, note: string) {
  const admin = await requireAdminAuth();
  if (!note?.trim()) {
    throw new Error("Note content cannot be empty.");
  }

  const enquiryNote = await prisma.enquiryNote.create({
    data: {
      enquiryId,
      authorEmail: admin.email,
      note: note.trim(),
    },
  });

  await logAdminActivity("ENQUIRY_NOTE_ADDED", "Enquiry", enquiryId, {
    noteId: enquiryNote.id,
  });

  revalidatePath("/admin/enquiries");
  return { success: true, note: enquiryNote };
}

export async function deleteEnquiry(id: string) {
  await requireAdminAuth();

  await prisma.enquiry.delete({
    where: { id },
  });

  await logAdminActivity("ENQUIRY_DELETED", "Enquiry", id);

  revalidatePath("/admin/enquiries");
  return { success: true };
}

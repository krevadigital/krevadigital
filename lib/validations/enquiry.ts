import { z } from "zod";

export const enquirySchema = z.object({
  serviceType: z.string().trim().min(1, "Please select a service."),
  hireType: z.string().trim().max(64).nullable().optional(),
  budgetRange: z.string().trim().max(80).optional().default(""),
  timeline: z.string().trim().max(80).optional().default(""),
  description: z
    .string()
    .trim()
    .min(
      10,
      "Please share at least 10 characters describing your project requirements."
    )
    .max(5000, "Project description is too long."),
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(120, "Name is too long."),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number.")
    .max(30, "Phone number is too long."),
  company: z.string().trim().max(120).optional(),
  attachmentUrl: z.string().trim().max(500).optional(),
  // Honeypot spam trap: must remain empty
  website_hp: z.string().max(0, "Spam detected").optional(),
});

export type EnquiryFormInput = z.input<typeof enquirySchema>;
export type EnquiryFormValues = z.infer<typeof enquirySchema>;

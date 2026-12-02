"use server";

import { prisma } from "@/lib/prisma";
import { requireAdminAuth, logAdminActivity } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function getSiteSettings() {
  try {
    const settings = await prisma.siteSetting.findMany();
    const map: Record<string, string> = {};
    settings.forEach((s) => {
      map[s.key] = s.value;
    });
    return map;
  } catch {
    return {};
  }
}

export async function updateSiteSettings(settings: Record<string, string>) {
  await requireAdminAuth();

  for (const [key, value] of Object.entries(settings)) {
    await prisma.siteSetting.upsert({
      where: { key },
      update: { value },
      create: {
        key,
        value,
        group: key.startsWith("seo_") ? "seo" : key.startsWith("analytics_") ? "analytics" : "general",
      },
    });
  }

  await logAdminActivity("SITE_SETTINGS_UPDATED", "SiteSetting", undefined, {
    keysUpdated: Object.keys(settings),
  });

  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/about");
  revalidatePath("/contact");
  revalidatePath("/services");
  revalidatePath("/portfolio");
  revalidatePath("/blog");
  revalidatePath("/admin/settings");

  return { success: true };
}

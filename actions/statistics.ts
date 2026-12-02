"use server";

import { prisma } from "@/lib/prisma";
import { requireAdminAuth, logAdminActivity } from "@/lib/auth";
import {
  statisticSchema,
  type StatisticInput,
} from "@/lib/validations/statistic";
import { revalidatePath } from "next/cache";

function revalidateStatisticConsumers() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/statistics");
}

export async function createStatistic(input: StatisticInput) {
  await requireAdminAuth();

  const parsed = statisticSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid statistic input.");
  }

  const data = parsed.data;
  let displayOrder = data.displayOrder;
  if (displayOrder <= 0) {
    const maxOrder = await prisma.statistic.aggregate({
      _max: { displayOrder: true },
    });
    displayOrder = (maxOrder._max.displayOrder ?? 0) + 1;
  }

  const statistic = await prisma.statistic.create({
    data: {
      value: data.value,
      prefix: data.prefix?.trim() || null,
      suffix: data.suffix?.trim() || null,
      label: data.label.trim(),
      displayOrder,
      isActive: data.isActive,
    },
  });

  await logAdminActivity("STATISTIC_CREATED", "Statistic", statistic.id, {
    label: statistic.label,
    value: statistic.value,
  });

  revalidateStatisticConsumers();
  return { success: true, statistic };
}

export async function updateStatistic(id: string, input: StatisticInput) {
  await requireAdminAuth();

  const existing = await prisma.statistic.findUnique({ where: { id } });
  if (!existing) {
    throw new Error("Statistic not found.");
  }

  const parsed = statisticSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || "Invalid statistic input.");
  }

  const data = parsed.data;
  const statistic = await prisma.statistic.update({
    where: { id },
    data: {
      value: data.value,
      prefix: data.prefix?.trim() || null,
      suffix: data.suffix?.trim() || null,
      label: data.label.trim(),
      displayOrder: data.displayOrder,
      isActive: data.isActive,
    },
  });

  await logAdminActivity("STATISTIC_UPDATED", "Statistic", statistic.id, {
    label: statistic.label,
    value: statistic.value,
    isActive: statistic.isActive,
  });

  revalidateStatisticConsumers();
  return { success: true, statistic };
}

export async function toggleStatisticActive(id: string, isActive: boolean) {
  await requireAdminAuth();

  const statistic = await prisma.statistic.update({
    where: { id },
    data: { isActive: Boolean(isActive) },
  });

  await logAdminActivity("STATISTIC_STATUS_UPDATED", "Statistic", id, {
    label: statistic.label,
    isActive: statistic.isActive,
  });

  revalidateStatisticConsumers();
  return { success: true, statistic };
}

export async function reorderStatistics(orderedIds: string[]) {
  await requireAdminAuth();

  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    throw new Error("Invalid statistic order list.");
  }

  await prisma.$transaction(
    orderedIds.map((id, idx) =>
      prisma.statistic.update({
        where: { id },
        data: { displayOrder: idx + 1 },
      })
    )
  );

  await logAdminActivity("STATISTICS_REORDERED", "Statistic", undefined, {
    orderedIds,
  });

  revalidateStatisticConsumers();
  return { success: true };
}

export async function deleteStatistic(id: string) {
  await requireAdminAuth();

  const existing = await prisma.statistic.findUnique({ where: { id } });
  if (!existing) {
    throw new Error("Statistic not found.");
  }

  await prisma.statistic.delete({ where: { id } });

  await logAdminActivity("STATISTIC_DELETED", "Statistic", id, {
    label: existing.label,
  });

  revalidateStatisticConsumers();
  return { success: true };
}

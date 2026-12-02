import { z } from "zod";

export const statisticSchema = z.object({
  value: z.coerce
    .number({ message: "Please enter a valid number." })
    .finite("Value must be finite.")
    .min(0, "Value must be 0 or greater."),
  prefix: z
    .string()
    .trim()
    .max(12, "Prefix must be 12 characters or fewer.")
    .optional()
    .nullable(),
  suffix: z
    .string()
    .trim()
    .max(12, "Suffix must be 12 characters or fewer.")
    .optional()
    .nullable(),
  label: z
    .string()
    .trim()
    .min(2, "Label must be at least 2 characters.")
    .max(80, "Label must be 80 characters or fewer."),
  displayOrder: z.coerce
    .number({ message: "Display order must be a whole number." })
    .int("Display order must be a whole number.")
    .min(0, "Display order must be 0 or greater.")
    .max(9999, "Display order must be 9999 or less.")
    .default(0),
  isActive: z.boolean().default(true),
});

export type StatisticInput = z.input<typeof statisticSchema>;
export type StatisticParsed = z.infer<typeof statisticSchema>;

export function formatStatisticValue(stat: {
  value: number;
  prefix?: string | null;
  suffix?: string | null;
}): string {
  const numStr = Number.isInteger(stat.value)
    ? String(stat.value)
    : String(Number(stat.value.toFixed(2)));
  return `${stat.prefix || ""}${numStr}${stat.suffix || ""}`;
}

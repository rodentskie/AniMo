import "server-only";
import type { ProductionOutlook } from "@/generated/prisma/enums";

export const OUTLOOK_THRESHOLD = 0.05;

export function getOutlook(
  historicalAvg: number,
  forecastAvg: number,
): ProductionOutlook {
  if (forecastAvg > historicalAvg * (1 + OUTLOOK_THRESHOLD)) return "HIGH";
  if (forecastAvg < historicalAvg * (1 - OUTLOOK_THRESHOLD)) return "LOW";
  return "MODERATE";
}

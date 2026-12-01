import "server-only";
import type { IrrigationStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

export const MIN_YEARS = 10;

export interface Series {
  years: number[];
  values: number[];
}

export type SeriesValidation = { ok: true } | { ok: false; reason: string };

export async function loadSeries(
  locationId: string,
  irrigation: IrrigationStatus,
): Promise<Series> {
  const records = await prisma.productionRecord.findMany({
    where: { locationId, irrigation },
    orderBy: { year: "asc" },
    select: { year: true, production: true },
  });

  return {
    years: records.map((r) => r.year),
    values: records.map((r) => r.production.toNumber()),
  };
}

export function validateSeries(series: Series, minYears = MIN_YEARS): SeriesValidation {
  const { years } = series;

  if (years.length < minYears) {
    return { ok: false, reason: `At least ${minYears} years of data are needed` };
  }

  const present = new Set(years);
  const missing: number[] = [];
  for (let year = years[0]; year <= years[years.length - 1]; year++) {
    if (!present.has(year)) missing.push(year);
  }

  if (missing.length > 0) {
    return { ok: false, reason: `Missing data for ${missing.join(", ")}` };
  }

  return { ok: true };
}

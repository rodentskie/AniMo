import "server-only";
import { getDataRange, selectYears, type DataRange, type YearSelection } from "@/lib/arima/validate";
import { prisma } from "@/lib/prisma";
import type { SeriesIrrigation } from "@/types/production";

export { MIN_YEARS, validateSeries, type SeriesValidation } from "@/lib/arima/validate";

export interface Series {
  years: number[];
  values: number[];
}

export interface LoadedSeries extends Series {
  // Combined only: years in the selection where one irrigation status has no record.
  incompleteYears: number[];
  // First and last year of the whole series, before the selection.
  dataRange: DataRange | null;
}

interface YearValue {
  year: number;
  value: number;
}

async function loadSingle(locationId: string, irrigation: "IRRIGATED" | "NON_IRRIGATED"): Promise<YearValue[]> {
  const records = await prisma.productionRecord.findMany({
    where: { locationId, irrigation },
    orderBy: { year: "asc" },
    select: { year: true, production: true },
  });
  return records.map((r) => ({ year: r.year, value: r.production.toNumber() }));
}

// Sum of both statuses per year. A year counts only if every status the location has data for
// is present, so a partial total never looks like a drop.
async function loadCombined(locationId: string): Promise<{ complete: YearValue[]; incomplete: number[] }> {
  const records = await prisma.productionRecord.findMany({
    where: { locationId },
    orderBy: { year: "asc" },
    select: { year: true, irrigation: true, production: true },
  });

  const statuses = new Set(records.map((r) => r.irrigation));
  const byYear = new Map<number, { value: number; count: number }>();
  for (const record of records) {
    const total = byYear.get(record.year) ?? { value: 0, count: 0 };
    byYear.set(record.year, { value: total.value + record.production.toNumber(), count: total.count + 1 });
  }

  const complete: YearValue[] = [];
  const incomplete: number[] = [];
  for (const [year, total] of byYear) {
    if (total.count === statuses.size) complete.push({ year, value: total.value });
    else incomplete.push(year);
  }
  return { complete, incomplete };
}

export async function loadSeries(
  locationId: string,
  irrigation: SeriesIrrigation,
  selection: YearSelection = {},
): Promise<LoadedSeries> {
  const { complete, incomplete } =
    irrigation === "COMBINED"
      ? await loadCombined(locationId)
      : { complete: await loadSingle(locationId, irrigation), incomplete: [] };

  const dataRange = getDataRange({ years: complete.map((p) => p.year), incompleteYears: incomplete });
  const { years, incompleteYears } = selectYears(
    { years: complete.map((p) => p.year), incompleteYears: incomplete },
    selection,
  );
  const selected = new Set(years);
  const points = complete.filter((p) => selected.has(p.year));

  return {
    years,
    values: points.map((p) => p.value),
    incompleteYears,
    dataRange,
  };
}

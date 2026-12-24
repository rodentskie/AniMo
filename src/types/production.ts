import { z } from "zod";

export const MIN_YEAR = 1900;
export const MAX_PRODUCTION = 1e12; // exclusive; fits Decimal(14, 2)

export const IRRIGATION_STATUSES = ["IRRIGATED", "NON_IRRIGATED"] as const;
export type Irrigation = (typeof IRRIGATION_STATUSES)[number];

export const IRRIGATION_LABELS: Record<Irrigation, string> = {
  IRRIGATED: "Irrigated",
  NON_IRRIGATED: "Non-Irrigated",
};

// A modelled series. COMBINED is the per-year sum of both statuses; a record is never COMBINED.
export const SERIES_IRRIGATIONS = [...IRRIGATION_STATUSES, "COMBINED"] as const;
export type SeriesIrrigation = (typeof SERIES_IRRIGATIONS)[number];

export const SERIES_LABELS: Record<SeriesIrrigation, string> = {
  ...IRRIGATION_LABELS,
  COMBINED: "Combined Total (Irrigated + Non-irrigated)",
};

export const seriesIrrigationSchema = z.enum(SERIES_IRRIGATIONS, { error: "Select an irrigation status" });

const currentYear = () => new Date().getFullYear();

// Form values arrive as strings; an empty string means "missing", not 0.
function numberInput(label: string) {
  return z.preprocess(
    (value) => (typeof value === "string" ? (value.trim() === "" ? undefined : Number(value)) : value),
    z.number({
      error: (issue) => (issue.input === undefined ? `${label} is required` : `${label} must be a number`),
    }),
  );
}

function hasAtMostTwoDecimals(value: number): boolean {
  const cents = value * 100;
  return Math.abs(cents - Math.round(cents)) < 1e-6;
}

export const yearSchema = numberInput("Year").pipe(
  z
    .number()
    .int("Year must be a whole number")
    .min(MIN_YEAR, `Year must be ${MIN_YEAR} or later`)
    .refine((year) => year <= currentYear(), { error: () => `Year must be ${currentYear()} or earlier` }),
);

export const irrigationSchema = z.enum(IRRIGATION_STATUSES, { error: "Select an irrigation status" });

export const productionSchema = numberInput("Production").pipe(
  z
    .number()
    .min(0, "Production can't be negative")
    .lt(MAX_PRODUCTION, "Production is too large")
    .refine(hasAtMostTwoDecimals, "Production can have at most 2 decimals"),
);

export const productionRecordIdSchema = z.cuid("Invalid record");

export const productionRecordSchema = z.object({
  locationId: z.cuid("Select a province"),
  year: yearSchema,
  irrigation: irrigationSchema,
  production: productionSchema,
});

export type ProductionRecordInput = z.input<typeof productionRecordSchema>;
export type ProductionRecordData = z.output<typeof productionRecordSchema>;
export type ProductionFieldName = keyof ProductionRecordData;

export interface ProductionRecordRow {
  id: string;
  year: number;
  irrigation: Irrigation;
  production: string; // Decimal serialised for client components
}

export interface ProductionChartPoint {
  year: number;
  irrigated: number | null;
  nonIrrigated: number | null;
}

export interface SaveProductionResult {
  id: string;
  status: "created" | "updated";
}

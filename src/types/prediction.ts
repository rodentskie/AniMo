import { z } from "zod";
import { seriesIrrigationSchema, type SeriesIrrigation } from "@/types/production";

export const FORECAST_HORIZON = 5; // default
export const HORIZON_MIN = 1;
export const HORIZON_MAX = 15;
export const HORIZON_MARKS = [1, 5, 10, 15] as const;
export const CHART_ACTUAL_YEARS = 10;

// Optional historical start and end years; the action checks them against the series' data.
export const yearRangeShape = {
  fromYear: z.int("Start year must be a whole number").optional(),
  toYear: z.int("End year must be a whole number").optional(),
};

export function isOrderedRange({ fromYear, toYear }: { fromYear?: number; toYear?: number }): boolean {
  return fromYear === undefined || toYear === undefined || fromYear < toYear;
}

export const YEAR_ORDER_ERROR = "The start year must be before the end year";

export const runPredictionSchema = z
  .object({
    locationId: z.cuid("Select a province"),
    irrigation: seriesIrrigationSchema,
    horizon: z
      .int("Horizon must be a whole number of years")
      .min(HORIZON_MIN, `Horizon must be at least ${HORIZON_MIN} year`)
      .max(HORIZON_MAX, `Horizon can be at most ${HORIZON_MAX} years`)
      .default(FORECAST_HORIZON),
    ...yearRangeShape,
  })
  .refine(isOrderedRange, { error: YEAR_ORDER_ERROR, path: ["toYear"] });

export type RunPredictionInput = z.input<typeof runPredictionSchema>;

export interface RunPredictionResult {
  predictionId: string;
}

export interface ForecastPointRow {
  year: number;
  production: number;
  lowerBound: number | null;
  upperBound: number | null;
}

export interface ActualPoint {
  year: number;
  production: number;
}

export interface ForecastChartPoint {
  year: number;
  actual: number | null;
  forecast: number | null;
  range: [number, number] | null;
}

export interface PredictionParams {
  location: string;
  irrigation: SeriesIrrigation;
}

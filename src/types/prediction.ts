import { z } from "zod";
import type { ParamSelection } from "@/generated/prisma/enums";
import { MAX_D, MAX_P, MAX_Q } from "@/types/model";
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

const orderField = (label: string, max: number) =>
  z
    .int(`${label} must be a whole number`)
    .min(0, `${label} must be between 0 and ${max}`)
    .max(max, `${label} must be between 0 and ${max}`);

// How the run's (p, d, q) is chosen.
export const paramsSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("AUTO_AICC") }),
  z.object({ mode: z.literal("ACTIVE_MODEL") }),
  z.object({
    mode: z.literal("MANUAL"),
    p: orderField("p", MAX_P),
    d: orderField("d", MAX_D),
    q: orderField("q", MAX_Q),
  }),
]);

export type PredictionParamsInput = z.infer<typeof paramsSchema>;

export const PARAM_SELECTION_LABELS: Record<ParamSelection, string> = {
  AUTO_AICC: "Automatic",
  MANUAL: "Manual",
  ACTIVE_MODEL: "Active model",
};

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
    params: paramsSchema.default({ mode: "AUTO_AICC" }),
  })
  .refine(isOrderedRange, { error: YEAR_ORDER_ERROR, path: ["toYear"] });

export type RunPredictionInput = z.input<typeof runPredictionSchema>;

export interface RunPredictionResult {
  predictionId: string;
}

// Saved in Prediction.coefficients.
export const fitCoefficientsSchema = z.object({
  ar: z.array(z.number()),
  ma: z.array(z.number()),
  mean: z.number(),
});

export type FitCoefficients = z.infer<typeof fitCoefficientsSchema>;

// The fit summary of a run, as saved. Every field is null when the summary couldn't be read
// (aicc may still be an approximation in Automatic mode).
export interface FittedParameters {
  coefficients: FitCoefficients | null;
  sigma2: number | null;
  logLik: number | null;
  aic: number | null;
  aicc: number | null;
  selection: ParamSelection;
  candidatesTried: number | null;
}

export interface RunMetrics {
  aicc: number | null;
  testSize: number | null;
  mae: number | null;
  rmse: number | null;
  mape: number | null;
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

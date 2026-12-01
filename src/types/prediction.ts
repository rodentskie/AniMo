import { z } from "zod";
import { irrigationSchema, type Irrigation } from "@/types/production";

export const FORECAST_HORIZON = 5;
export const CHART_ACTUAL_YEARS = 10;

export const runPredictionSchema = z.object({
  locationId: z.cuid("Select a province"),
  irrigation: irrigationSchema,
});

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
  irrigation: Irrigation;
}

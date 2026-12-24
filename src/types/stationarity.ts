import { z } from "zod";
import { isOrderedRange, YEAR_ORDER_ERROR, yearRangeShape } from "@/types/prediction";
import { seriesIrrigationSchema } from "@/types/production";

export const ADF_MAX_D = 2;
export const ADF_SIGNIFICANCE = 0.05;

export interface AdfCriticalValues {
  "1%": number;
  "5%": number;
  "10%": number;
}

export interface AdfResult {
  d: number; // differencing applied before the test
  statistic: number; // t-statistic on γ
  pValue: number;
  usedLag: number;
  nobs: number; // effective observations
  criticalValues: AdfCriticalValues;
  isStationary: boolean; // pValue < ADF_SIGNIFICANCE
}

export interface DifferencingSuggestion {
  d: number;
  results: AdfResult[];
}

export const runAdfTestSchema = z
  .object({
    locationId: z.cuid("Select a province"),
    irrigation: seriesIrrigationSchema,
    ...yearRangeShape,
    d: z.int("Differencing must be a whole number").min(0).max(ADF_MAX_D).default(0),
  })
  .refine(isOrderedRange, { error: YEAR_ORDER_ERROR, path: ["toYear"] });

export type RunAdfTestInput = z.input<typeof runAdfTestSchema>;

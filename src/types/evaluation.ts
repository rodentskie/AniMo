import { z } from "zod";
import { isOrderedRange, YEAR_ORDER_ERROR, yearRangeShape } from "@/types/prediction";
import { seriesIrrigationSchema } from "@/types/production";

export const TEST_SIZE = 3;
export const TEST_SIZE_OPTIONS = [3, 5] as const;
export type TestSize = (typeof TEST_SIZE_OPTIONS)[number];

export const testSizeSchema = z.literal(TEST_SIZE_OPTIONS, { error: "Select a test size" });

export const runEvaluationSchema = z
  .object({
    locationId: z.cuid("Select a province"),
    irrigation: seriesIrrigationSchema,
    testSize: testSizeSchema,
    ...yearRangeShape,
  })
  .refine(isOrderedRange, { error: YEAR_ORDER_ERROR, path: ["toYear"] });

export type RunEvaluationInput = z.input<typeof runEvaluationSchema>;

export interface EvaluationMetrics {
  mae: number;
  rmse: number;
  mape: number;
}

export interface RunEvaluationResult extends EvaluationMetrics {
  evaluationId: string;
}

export interface EvaluationPointRow {
  year: number;
  actual: number;
  predicted: number;
}

import { z } from "zod";
import type { ChartCsv } from "@/types/charts";
import { seriesIrrigationSchema } from "@/types/production";

// Bad or missing values fall back to the defaults instead of failing the page.
export const reportParamsSchema = z.object({
  locationId: z.cuid().optional().catch(undefined),
  irrigation: seriesIrrigationSchema.catch("IRRIGATED"),
});

export type ReportParams = z.output<typeof reportParamsSchema>;

export interface ReportCsv extends ChartCsv {
  fileName: string;
}

import { z } from "zod";
import type { IrrigationFilter } from "@/types/charts";
import { IRRIGATION_STATUSES } from "@/types/production";

// URL search params are checked one by one, so one bad value keeps the others.
export const dashboardLocationParamSchema = z.string().trim().min(1).max(64);
export const dashboardYearParamSchema = z.coerce.number().int();
export const dashboardIrrigationParamSchema = z.enum(["ALL", ...IRRIGATION_STATUSES]);

export type SearchParams = Record<string, string | string[] | undefined>;

export interface DashboardFilterValues {
  // null = all active locations.
  locationId: string | null;
  from: number;
  to: number;
  irrigation: IrrigationFilter;
}

export interface YearValue {
  year: number;
  production: number;
}

export interface DashboardKpis {
  latest: YearValue | null;
  total: number;
  averageAnnual: number | null;
  peak: YearValue | null;
  irrigated: number;
  // Irrigated ÷ total, 0–1; null when the total is 0.
  irrigatedShare: number | null;
  records: number;
}

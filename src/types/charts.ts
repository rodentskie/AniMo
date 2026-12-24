import type { CsvCell } from "@/lib/csv-export";
import type { ModelOrder } from "@/types/model";
import type { ForecastPointRow } from "@/types/prediction";
import { IRRIGATION_LABELS, type Irrigation, type SeriesIrrigation } from "@/types/production";

// One production record, flattened for client-side filtering.
export interface ProductionPoint {
  locationId: string;
  locationLabel: string;
  year: number;
  irrigation: Irrigation;
  production: number;
}

// The latest saved prediction for one location + irrigation status.
export interface LatestPredictionData {
  locationId: string;
  irrigation: SeriesIrrigation;
  lastActualYear: number;
  model: ModelOrder;
  points: ForecastPointRow[];
}

export interface LocationChip {
  id: string;
  label: string;
}

// "ALL" is a display sum of both statuses; its estimate is the COMBINED series.
export type IrrigationFilter = "ALL" | Irrigation;

export const IRRIGATION_FILTERS: IrrigationFilter[] = ["ALL", "IRRIGATED", "NON_IRRIGATED"];

export const IRRIGATION_FILTER_LABELS: Record<IrrigationFilter, string> = {
  ALL: "All (Irrigated + Non-irrigated)",
  ...IRRIGATION_LABELS,
};

export function isIrrigationFilter(value: string): value is IrrigationFilter {
  return (IRRIGATION_FILTERS as string[]).includes(value);
}

export type TrendChartType = "line" | "area";

export interface YearRange {
  from: number;
  to: number;
}

export interface ChartCsv {
  header: string[];
  rows: CsvCell[][];
}

export interface YearTotal {
  year: number;
  production: number;
}

export interface IrrigationComparisonPoint {
  year: number;
  irrigated: number | null;
  nonIrrigated: number | null;
}

export interface YoyChangePoint {
  year: number;
  change: number;
}

// Location comparison rows: `year` plus one value per location id.
export type LocationComparisonRow = { year: number } & Record<string, number | null>;

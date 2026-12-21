import type { Irrigation, ProductionRecordRow } from "@/types/production"

export const RECORD_SORTS = ["year-desc", "year-asc", "production-desc", "production-asc"] as const
export type RecordSort = (typeof RECORD_SORTS)[number]

export const RECORD_SORT_LABELS: Record<RecordSort, string> = {
  "year-desc": "Year (Newest First)",
  "year-asc": "Year (Oldest First)",
  "production-desc": "Production (High→Low)",
  "production-asc": "Production (Low→High)",
}

// The ⇅ toggle keeps the field and flips the direction.
export const REVERSED_SORT: Record<RecordSort, RecordSort> = {
  "year-desc": "year-asc",
  "year-asc": "year-desc",
  "production-desc": "production-asc",
  "production-asc": "production-desc",
}

export type IrrigationFilter = Irrigation | "ALL"

export interface RecordFilters {
  query: string
  irrigation: IrrigationFilter
  sort: RecordSort
}

export function isRecordSort(value: string): value is RecordSort {
  return RECORD_SORTS.some((sort) => sort === value)
}

export function isIrrigationFilter(value: string): value is IrrigationFilter {
  return value === "ALL" || value === "IRRIGATED" || value === "NON_IRRIGATED"
}

function compare(a: ProductionRecordRow, b: ProductionRecordRow, sort: RecordSort): number {
  const [field, direction] = sort.split("-")
  const sign = direction === "asc" ? 1 : -1
  const primary = field === "year" ? a.year - b.year : Number(a.production) - Number(b.production)
  if (primary !== 0) return primary * sign
  // Stable, predictable order for ties: newest year, then irrigated before non-irrigated.
  return b.year - a.year || a.irrigation.localeCompare(b.irrigation)
}

// The page loads one location, so the location label matches every row or none.
export function filterAndSortRecords(
  records: ProductionRecordRow[],
  locationName: string,
  { query, irrigation, sort }: RecordFilters,
): ProductionRecordRow[] {
  const needle = query.trim().toLowerCase()
  const locationMatches = needle !== "" && locationName.toLowerCase().includes(needle)

  return records
    .filter((record) => irrigation === "ALL" || record.irrigation === irrigation)
    .filter((record) => needle === "" || locationMatches || String(record.year).includes(needle))
    .sort((a, b) => compare(a, b, sort))
}

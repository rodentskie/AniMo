import { matchesIrrigation, totalsByYear } from "@/lib/visualizations"
import type { ProductionPoint, YearRange } from "@/types/charts"
import {
  dashboardIrrigationParamSchema,
  dashboardLocationParamSchema,
  dashboardYearParamSchema,
  type DashboardFilterValues,
  type DashboardKpis,
  type SearchParams,
} from "@/types/dashboard"

export const DASHBOARD_PATH = "/dashboard"

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

function parseYear(value: string | string[] | undefined, bounds: YearRange): number | null {
  const parsed = dashboardYearParamSchema.safeParse(first(value))
  if (!parsed.success || parsed.data < bounds.from || parsed.data > bounds.to) return null
  return parsed.data
}

// Invalid or unknown values fall back to the defaults: all locations, the full year range, both statuses.
export function parseDashboardFilters(
  params: SearchParams,
  bounds: YearRange,
  locationIds: string[],
): DashboardFilterValues {
  const location = dashboardLocationParamSchema.safeParse(first(params.locationId))
  const irrigation = dashboardIrrigationParamSchema.safeParse(first(params.irrigation))
  let from = parseYear(params.from, bounds) ?? bounds.from
  let to = parseYear(params.to, bounds) ?? bounds.to
  if (from > to) [from, to] = [bounds.from, bounds.to]

  return {
    locationId: location.success && locationIds.includes(location.data) ? location.data : null,
    from,
    to,
    irrigation: irrigation.success ? irrigation.data : "ALL",
  }
}

// Only non-default values go in the URL.
export function dashboardHref(filters: Partial<DashboardFilterValues>): string {
  const params = new URLSearchParams()
  if (filters.locationId) params.set("locationId", filters.locationId)
  if (filters.from !== undefined) params.set("from", String(filters.from))
  if (filters.to !== undefined) params.set("to", String(filters.to))
  if (filters.irrigation && filters.irrigation !== "ALL") params.set("irrigation", filters.irrigation)
  const query = params.toString()
  return query ? `${DASHBOARD_PATH}?${query}` : DASHBOARD_PATH
}

export function filterDashboardRecords(records: ProductionPoint[], filters: DashboardFilterValues): ProductionPoint[] {
  return records.filter(
    (record) =>
      (filters.locationId === null || record.locationId === filters.locationId) &&
      matchesIrrigation(record, filters.irrigation) &&
      record.year >= filters.from &&
      record.year <= filters.to,
  )
}

// `records` are already filtered by location, years and irrigation status.
export function computeKpis(records: ProductionPoint[]): DashboardKpis {
  const totals = totalsByYear(records, "ALL")
  const total = totals.reduce((sum, item) => sum + item.production, 0)
  const irrigated = records
    .filter((record) => record.irrigation === "IRRIGATED")
    .reduce((sum, record) => sum + record.production, 0)
  const peak = totals.reduce<DashboardKpis["peak"]>(
    (best, item) => (best === null || item.production > best.production ? item : best),
    null,
  )

  return {
    latest: totals.at(-1) ?? null,
    total,
    averageAnnual: totals.length > 0 ? total / totals.length : null,
    peak,
    irrigated,
    irrigatedShare: total > 0 ? irrigated / total : null,
    records: records.length,
  }
}

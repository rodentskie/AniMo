import type {
  IrrigationComparisonPoint,
  IrrigationFilter,
  LatestPredictionData,
  LocationComparisonRow,
  ProductionPoint,
  YearRange,
  YearTotal,
  YoyChangePoint,
} from "@/types/charts"
import type { ForecastChartPoint } from "@/types/prediction"
import type { Irrigation } from "@/types/production"

export interface ChartFilters {
  locationIds: string[]
  irrigation: IrrigationFilter
  range: YearRange
}

export function getYearBounds(records: ProductionPoint[]): YearRange | null {
  if (records.length === 0) return null
  let from = records[0].year
  let to = records[0].year
  for (const { year } of records) {
    if (year < from) from = year
    if (year > to) to = year
  }
  return { from, to }
}

const inRange = (year: number, range: YearRange) => year >= range.from && year <= range.to

// Locations + years; the irrigation filter is applied per chart, since chart 4 needs both statuses.
export function filterByLocationAndYear(records: ProductionPoint[], filters: ChartFilters): ProductionPoint[] {
  const ids = new Set(filters.locationIds)
  return records.filter((record) => ids.has(record.locationId) && inRange(record.year, filters.range))
}

export function matchesIrrigation(record: ProductionPoint, irrigation: IrrigationFilter): boolean {
  return irrigation === "ALL" || record.irrigation === irrigation
}

function sumByYear(records: ProductionPoint[]): Map<number, number> {
  const totals = new Map<number, number>()
  for (const record of records) totals.set(record.year, (totals.get(record.year) ?? 0) + record.production)
  return totals
}

export function totalsByYear(records: ProductionPoint[], irrigation: IrrigationFilter): YearTotal[] {
  const totals = sumByYear(records.filter((record) => matchesIrrigation(record, irrigation)))
  return [...totals.entries()].sort(([a], [b]) => a - b).map(([year, production]) => ({ year, production }))
}

export function locationComparison(
  records: ProductionPoint[],
  irrigation: IrrigationFilter,
  locationIds: string[],
): LocationComparisonRow[] {
  const rows = new Map<number, LocationComparisonRow>()
  for (const record of records) {
    if (!matchesIrrigation(record, irrigation)) continue
    const row = rows.get(record.year) ?? ({ year: record.year } as LocationComparisonRow)
    row[record.locationId] = (row[record.locationId] ?? 0) + record.production
    rows.set(record.year, row)
  }
  // Missing values become null, so lines break instead of dropping to 0.
  return [...rows.values()]
    .sort((a, b) => a.year - b.year)
    .map((row) => {
      const filled = { ...row }
      for (const id of locationIds) filled[id] = row[id] ?? null
      return filled
    })
}

export function irrigationComparison(records: ProductionPoint[], irrigation: IrrigationFilter): IrrigationComparisonPoint[] {
  const byStatus = (status: Irrigation) =>
    irrigation === "ALL" || irrigation === status
      ? sumByYear(records.filter((record) => record.irrigation === status))
      : new Map<number, number>()
  const irrigated = byStatus("IRRIGATED")
  const nonIrrigated = byStatus("NON_IRRIGATED")
  const years = [...new Set([...irrigated.keys(), ...nonIrrigated.keys()])].sort((a, b) => a - b)
  return years.map((year) => ({
    year,
    irrigated: irrigated.get(year) ?? null,
    nonIrrigated: nonIrrigated.get(year) ?? null,
  }))
}

// Changes only between consecutive years; a gap in the data skips that year.
export function yoyChanges(totals: YearTotal[]): YoyChangePoint[] {
  const changes: YoyChangePoint[] = []
  for (let i = 1; i < totals.length; i++) {
    const previous = totals[i - 1]
    const current = totals[i]
    if (current.year - previous.year === 1) {
      changes.push({ year: current.year, change: current.production - previous.production })
    }
  }
  return changes
}

// Actual values inside the range, then the forecast. The forecast and band start on the
// last actual point, so they join the actual line; the forecast is never cut by the range.
export function historicalVsEstimated(
  actuals: YearTotal[],
  prediction: LatestPredictionData,
  range: YearRange,
): ForecastChartPoint[] {
  const { lastActualYear } = prediction
  const data: ForecastChartPoint[] = actuals
    .filter(({ year }) => year <= lastActualYear && (inRange(year, range) || year === lastActualYear))
    .map(({ year, production }) => ({
      year,
      actual: production,
      forecast: year === lastActualYear ? production : null,
      range: year === lastActualYear ? [production, production] : null,
    }))
  for (const point of prediction.points) {
    const band: [number, number] | null =
      point.lowerBound !== null && point.upperBound !== null ? [point.lowerBound, point.upperBound] : null
    data.push({ year: point.year, actual: null, forecast: point.production, range: band })
  }
  return data
}

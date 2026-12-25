import { toFileSlug, todayStamp, type CsvCell } from "@/lib/csv-export"
import type { ForecastPointRow } from "@/types/prediction"
import type { ReportCsv } from "@/types/report"
import { SERIES_LABELS, type SeriesIrrigation } from "@/types/production"

// The report card on the page; the PDF download copies it.
export const REPORT_CARD_ID = "report-card"

export interface ReportSeries {
  years: number[]
  values: number[]
}

// "2010–2024 (15 yrs)", or "No records" for an empty series.
export function formatDatasetSummary(series: ReportSeries): string {
  const first = series.years[0]
  const last = series.years[series.years.length - 1]
  if (first === undefined || last === undefined) return "No records"
  return formatYearSpan(first, last, series.years.length)
}

// A fitted series has no gaps, so the count defaults to every year in the span.
export function formatYearSpan(first: number, last: number, count = last - first + 1): string {
  return `${first}–${last} (${count} ${count === 1 ? "yr" : "yrs"})`
}

// "animo-report-<location>-<series>-<yyyy-mm-dd>.<extension>"
export function reportFileName(
  locationLabel: string,
  irrigation: SeriesIrrigation,
  extension: "csv" | "pdf",
  date = new Date(),
): string {
  const slug = toFileSlug(`${locationLabel} ${SERIES_LABELS[irrigation]}`)
  return `animo-report-${slug}-${todayStamp(date)}.${extension}`
}

// One file: every historical record, then the saved estimates with their 95% bounds.
export function buildReportCsv(
  locationLabel: string,
  irrigation: SeriesIrrigation,
  series: ReportSeries,
  points: ForecastPointRow[],
  date = new Date(),
): ReportCsv {
  const historical: CsvCell[][] = series.years.map((year, i) => [year, "Historical", series.values[i], null, null])
  const estimated: CsvCell[][] = points.map((point) => [
    point.year,
    "Estimated",
    point.production,
    point.lowerBound,
    point.upperBound,
  ])
  return {
    fileName: reportFileName(locationLabel, irrigation, "csv", date),
    header: ["Year", "Type", "Production (MT)", "95% Lower (MT)", "95% Upper (MT)"],
    rows: [...historical, ...estimated],
  }
}

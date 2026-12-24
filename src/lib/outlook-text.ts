import type { ProductionOutlook } from "@/generated/prisma/enums"
import { OUTLOOK_THRESHOLD } from "@/lib/arima/outlook"
import { formatModelOrder, type ModelOrder } from "@/types/model"
import type { ForecastPointRow } from "@/types/prediction"

export interface OutlookText {
  badge: string
  colorPalette: "brand" | "accent" | "danger"
  outlook: string
  recommendation: string
}

export const OUTLOOK_TEXT: Record<ProductionOutlook, OutlookText> = {
  HIGH: {
    badge: "Favorable",
    colorPalette: "brand",
    outlook: "Estimated production is above historical average.",
    recommendation: "You may consider planting rice in the next season.",
  },
  MODERATE: {
    badge: "Moderate",
    colorPalette: "accent",
    outlook: "Estimated production is close to the historical average.",
    recommendation: "Planting is reasonable; keep monitoring local conditions.",
  },
  LOW: {
    badge: "Low",
    colorPalette: "danger",
    outlook: "Estimated production is below historical average.",
    recommendation: "Consider preparing for lower production (e.g. irrigation support, alternative crops).",
  },
}

export const OUTLOOK_NOTE = "Based on the ARIMA forecast only. Weather and other local factors are not included."

const MT_FORMAT = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// Metric tons with 2 decimals, so the KPIs, sentence and table show the same numbers.
export function formatMt(value: number): string {
  return MT_FORMAT.format(value)
}

// Percentage difference of the forecast average from the historical average, e.g. 8.2 for +8.2%.
export function percentVsHistorical(forecastAvg: number, historicalAvg: number): number | null {
  if (historicalAvg === 0) return null
  return ((forecastAvg - historicalAvg) / historicalAvg) * 100
}

export function formatPercentVsHistorical(percent: number | null): string {
  if (percent === null) return "No historical average to compare"
  const sign = percent > 0 ? "+" : percent < 0 ? "−" : ""
  return `${sign}${Math.abs(percent).toFixed(1)}% vs. historical average`
}

export interface TextSegment {
  text: string
  strong: boolean
}

const plain = (text: string): TextSegment => ({ text, strong: false })
const strong = (text: string): TextSegment => ({ text, strong: true })

// "Using ARIMA(p, d, q), estimated production starts at X MT in Y₁ and reaches Z MT by Yₙ."
// Returned as segments so the page can bold the numbers. Empty when there are no points.
export function interpretationSegments(order: ModelOrder, points: ForecastPointRow[]): TextSegment[] {
  const first = points[0]
  const last = points[points.length - 1]
  if (!first || !last) return []

  return [
    plain(`Using ${formatModelOrder(order)}, estimated production starts at `),
    strong(`${formatMt(first.production)} MT`),
    plain(" in "),
    strong(String(first.year)),
    plain(" and reaches "),
    strong(`${formatMt(last.production)} MT`),
    plain(" by "),
    strong(String(last.year)),
    plain("."),
  ]
}

export type TrendDirection = "rise" | "fall" | "flat"

// Same ±5% rule as the outlook, applied to the first vs the last estimate.
export function trendDirection(first: number, last: number): TrendDirection {
  if (last > first * (1 + OUTLOOK_THRESHOLD)) return "rise"
  if (last < first * (1 - OUTLOOK_THRESHOLD)) return "fall"
  return "flat"
}

const TREND_VERB: Record<TrendDirection, string> = {
  rise: "rise",
  fall: "fall",
  flat: "stay about the same",
}

// "Production is expected to rise, from X MT (Y₁) to Z MT (Yₙ)." Empty when there are no points.
export function trendSegments(points: ForecastPointRow[]): TextSegment[] {
  const first = points[0]
  const last = points[points.length - 1]
  if (!first || !last) return []

  return [
    plain("Production is expected to "),
    strong(TREND_VERB[trendDirection(first.production, last.production)]),
    plain(", from "),
    strong(`${formatMt(first.production)} MT`),
    plain(` (${first.year}) to `),
    strong(`${formatMt(last.production)} MT`),
    plain(` (${last.year}).`),
  ]
}

// "The 95% interval in Yₙ spans A–B MT (±P%)." Empty when the last point has no interval.
export function uncertaintySegments(points: ForecastPointRow[]): TextSegment[] {
  const last = points[points.length - 1]
  if (!last || last.lowerBound === null || last.upperBound === null) return []

  const halfWidth = (last.upperBound - last.lowerBound) / 2
  const percent = last.production === 0 ? null : (halfWidth / Math.abs(last.production)) * 100
  return [
    plain(`The 95% interval in ${last.year} spans `),
    strong(`${formatMt(last.lowerBound)}–${formatMt(last.upperBound)} MT`),
    plain(percent === null ? "." : ` (±${percent.toFixed(1)}%).`),
  ]
}

import type { EvaluationPointRow } from "@/types/evaluation"

export interface ResidualPoint extends EvaluationPointRow {
  residual: number // actual − predicted, so positive means the model under-estimated
  percentError: number | null // residual as % of actual; null when actual is 0
}

export interface ResidualSummaryValues {
  meanResidual: number
  largest: ResidualPoint
}

interface StoredPoint {
  year: number
  actual: { toNumber(): number }
  predicted: { toNumber(): number }
}

const PERCENT_FORMAT = new Intl.NumberFormat("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function toEvaluationPointRows(points: StoredPoint[]): EvaluationPointRow[] {
  return points.map(({ year, actual, predicted }) => ({ year, actual: actual.toNumber(), predicted: predicted.toNumber() }))
}

// Rounded to the stored 2 decimals, so float noise never shows up as a tiny residual.
const round2 = (value: number) => Math.round(value * 100) / 100

export function toResiduals(points: EvaluationPointRow[]): ResidualPoint[] {
  return points.map((point) => {
    const residual = round2(point.actual - point.predicted)
    return { ...point, residual, percentError: point.actual === 0 ? null : (residual / point.actual) * 100 }
  })
}

// Null when there are no points.
export function summarizeResiduals(points: EvaluationPointRow[]): ResidualSummaryValues | null {
  const residuals = toResiduals(points)
  if (residuals.length === 0) return null
  return {
    meanResidual: round2(residuals.reduce((sum, point) => sum + point.residual, 0) / residuals.length),
    largest: residuals.reduce((max, point) => (Math.abs(point.residual) > Math.abs(max.residual) ? point : max)),
  }
}

export function formatSignedPercent(value: number | null): string {
  if (value === null) return "—"
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${PERCENT_FORMAT.format(Math.abs(value))}%`
}

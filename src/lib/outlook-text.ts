import type { ProductionOutlook } from "@/generated/prisma/enums"

export interface OutlookText {
  badge: string
  colorPalette: "green" | "yellow" | "red"
  outlook: string
  recommendation: string
}

export const OUTLOOK_TEXT: Record<ProductionOutlook, OutlookText> = {
  HIGH: {
    badge: "Favorable",
    colorPalette: "green",
    outlook: "Estimated production is above historical average.",
    recommendation: "You may consider planting rice in the next season.",
  },
  MODERATE: {
    badge: "Moderate",
    colorPalette: "yellow",
    outlook: "Estimated production is close to the historical average.",
    recommendation: "Planting is reasonable; keep monitoring local conditions.",
  },
  LOW: {
    badge: "Low",
    colorPalette: "red",
    outlook: "Estimated production is below historical average.",
    recommendation: "Consider preparing for lower production (e.g. irrigation support, alternative crops).",
  },
}

export const OUTLOOK_NOTE = "Based on the ARIMA forecast only. Weather and other local factors are not included."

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

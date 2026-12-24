import { ADF_SIGNIFICANCE, type AdfCriticalValues, type AdfResult } from "@/types/stationarity"

export interface AdfStatus {
  label: string
  colorPalette: "brand" | "accent"
}

export const ADF_STATUS: Record<"stationary" | "nonStationary", AdfStatus> = {
  stationary: { label: "Stationary", colorPalette: "brand" },
  nonStationary: { label: "Non-stationary", colorPalette: "accent" },
}

export const adfStatus = (result: AdfResult): AdfStatus =>
  result.isStationary ? ADF_STATUS.stationary : ADF_STATUS.nonStationary

const MIN_P_VALUE = 0.0001

// Negative values use a real minus sign so columns of statistics line up and read cleanly.
export const formatStatistic = (value: number, digits = 3) => value.toFixed(digits).replace("-", "−")

export const formatPValue = (value: number, digits = 4) =>
  value < MIN_P_VALUE ? `< ${MIN_P_VALUE}` : value.toFixed(digits)

export const CRITICAL_LEVELS: (keyof AdfCriticalValues)[] = ["1%", "5%", "10%"]

export interface AdfTile {
  label: string
  value: string
}

export function adfTiles(result: AdfResult): AdfTile[] {
  return [
    { label: "ADF Statistic", value: formatStatistic(result.statistic) },
    { label: "p-value", value: formatPValue(result.pValue) },
    ...CRITICAL_LEVELS.map((level) => ({
      label: `Critical ${level}`,
      value: formatStatistic(result.criticalValues[level]),
    })),
  ]
}

export const formatLags = (lags: number) => `${lags} ${lags === 1 ? "lag" : "lags"}`

export const adfSubtitle = (result: AdfResult) =>
  `Augmented Dickey-Fuller unit-root test · ${result.nobs} effective obs · ${formatLags(result.usedLag)}`

// "The ADF statistic (−2.41) is above the 5% critical value (−2.99), p = 0.14 → the series has a unit root (non-stationary)."
export function adfInterpretation(result: AdfResult): string {
  const critical = result.criticalValues["5%"]
  const side = result.statistic < critical ? "below" : "above"
  const p =
    result.pValue < MIN_P_VALUE
      ? `p < ${MIN_P_VALUE}`
      : `p = ${result.pValue < 0.01 ? formatPValue(result.pValue) : result.pValue.toFixed(2)}`
  const conclusion = result.isStationary
    ? "the series has no unit root (stationary)"
    : "the series has a unit root (non-stationary)"
  return `The ADF statistic (${formatStatistic(result.statistic, 2)}) is ${side} the 5% critical value (${formatStatistic(critical, 2)}), ${p} →${conclusion}.`
}

export const ADF_DECISION_NOTE = `Stationary when p < ${ADF_SIGNIFICANCE}. A non-stationary series is differenced and tested again.`

import type { Prisma } from "@/generated/prisma/client"
import { formatModelOrder, type ModelOrder } from "@/types/model"
import {
  fitCoefficientsSchema,
  PARAM_SELECTION_LABELS,
  type FitCoefficients,
  type FittedParameters,
} from "@/types/prediction"

// Shared by the Estimation page and the report, so both show the same numbers.

const COEFFICIENT_DIGITS = 4
const STAT_DIGITS = 2

const fixed = (value: number, digits: number) => value.toFixed(digits).replace(/^-/, "−")

export const formatCoefficient = (value: number) => fixed(value, COEFFICIENT_DIGITS)
export const formatStat = (value: number | null) => (value === null ? "—" : fixed(value, STAT_DIGITS))

// Null when the stored JSON is missing or isn't the expected shape.
export function parseCoefficients(value: Prisma.JsonValue | null): FitCoefficients | null {
  const parsed = fitCoefficientsSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

export interface FittedItem {
  label: string
  value: string
}

// Constant (only estimated when d = 0), the AR and MA lags, then σ², log-likelihood, AIC and AICc.
// Empty when the summary couldn't be read. `listed` joins each lag group into one item, e.g. AR = [0.0758].
function fittedItems(order: ModelOrder, fit: FittedParameters, listed: boolean): FittedItem[] {
  const { coefficients, sigma2, logLik, aic, aicc } = fit
  if (!coefficients) return []
  const items: FittedItem[] = []
  if (order.d === 0) items.push({ label: "Constant", value: formatCoefficient(coefficients.mean) })
  for (const [name, values] of [["AR", coefficients.ar], ["MA", coefficients.ma]] as const) {
    if (values.length === 0) continue
    if (listed) items.push({ label: name, value: `[${values.map(formatCoefficient).join(", ")}]` })
    else values.forEach((value, i) => items.push({ label: `${name}${i + 1}`, value: formatCoefficient(value) }))
  }
  items.push(
    { label: "σ²", value: formatStat(sigma2) },
    { label: "Log-likelihood", value: formatStat(logLik) },
    { label: "AIC", value: formatStat(aic) },
    { label: "AICc", value: formatStat(aicc) },
  )
  return items
}

// The one-line summary under the Estimation chart.
export const fittedLineItems = (order: ModelOrder, fit: FittedParameters) => fittedItems(order, fit, true)

// One row per coefficient, for the report table.
export const fittedTableRows = (order: ModelOrder, fit: FittedParameters) => fittedItems(order, fit, false)

// e.g. "ARIMA(0, 1, 2) · Automatic"
export function formatOrderWithSelection(order: ModelOrder, fit: Pick<FittedParameters, "selection">): string {
  return `${formatModelOrder(order)} · ${PARAM_SELECTION_LABELS[fit.selection]}`
}

export const FITTED_UNAVAILABLE = "Fitted coefficients unavailable for this run."

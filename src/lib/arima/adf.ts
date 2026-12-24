import "server-only";
import { mackinnonCrit, mackinnonP } from "@/lib/arima/adf-values";
import { ols, OlsError, type OlsFit } from "@/lib/arima/ols";
import { ADF_MAX_D, ADF_SIGNIFICANCE, type AdfResult, type DifferencingSuggestion } from "@/types/stationarity";

// Augmented Dickey-Fuller unit-root test with a constant only, matching statsmodels
// `adfuller(x, regression="c", autolag="AIC")`:
//   Δyₜ = α + γ·yₜ₋₁ + Σᵢ₌₁..ₖ βᵢ·Δyₜ₋ᵢ + εₜ, and the statistic is the t-value on γ.

export class AdfError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdfError";
  }
}

export const ADF_TOO_SHORT_ERROR = "The series is too short for the ADF stationarity test.";
const ADF_CONSTANT_ERROR = "The series is constant, so the ADF stationarity test can't run.";
const ADF_FIT_ERROR = "The ADF regression could not be fitted to this series.";

const TREND_TERMS = 1; // the constant

const diff = (values: number[]) => values.slice(1).map((value, i) => value - values[i]);

function difference(values: number[], d: number): number[] {
  let series = values;
  for (let i = 0; i < d; i++) series = diff(series);
  return series;
}

// statsmodels' default: ceil(12·(n/100)^¼), capped at n/2 − trend terms − 1 (Schwert 1989).
function defaultMaxLag(n: number): number {
  const schwert = Math.ceil(12 * Math.pow(n / 100, 1 / 4));
  return Math.min(Math.floor(n / 2) - TREND_TERMS - 1, schwert);
}

// Regresses Δyₜ on [1, yₜ₋₁, Δyₜ₋₁ … Δyₜ₋ₖ] for every t from `start`, so fits with the same
// `start` share a sample. `dx[t]` is yₜ₊₁ − yₜ, so the lagged level of `dx[t]` is `x[t]`.
function fitRegression(x: number[], dx: number[], lags: number, start: number): OlsFit {
  const rows: number[][] = [];
  const y: number[] = [];
  for (let t = start; t < dx.length; t++) {
    const lagged = Array.from({ length: lags }, (_, i) => dx[t - i - 1]);
    rows.push([1, x[t], ...lagged]);
    y.push(dx[t]);
  }
  return ols(rows, y);
}

const aic = ({ ssr, nobs, k }: OlsFit) => nobs * (Math.log(2 * Math.PI) + Math.log(ssr / nobs) + 1) + 2 * k;

// Lag with the smallest AIC on the common sample (ties go to the shorter lag, as in statsmodels).
function selectLag(x: number[], dx: number[], maxLag: number): number {
  let best: { lag: number; aic: number } | null = null;
  for (let lag = 0; lag <= maxLag; lag++) {
    try {
      const value = aic(fitRegression(x, dx, lag, maxLag));
      if (!best || value < best.aic) best = { lag, aic: value };
    } catch (error) {
      if (!(error instanceof OlsError)) throw error;
    }
  }
  if (!best) throw new AdfError(ADF_FIT_ERROR);
  return best.lag;
}

export function adfTest(values: number[], d = 0): AdfResult {
  const x = difference(values, d);
  const maxLag = defaultMaxLag(x.length);
  if (x.length < 2 || maxLag < 0) throw new AdfError(ADF_TOO_SHORT_ERROR);
  if (Math.max(...x) === Math.min(...x)) throw new AdfError(ADF_CONSTANT_ERROR);

  const dx = diff(x);
  const usedLag = selectLag(x, dx, maxLag);

  let fit: OlsFit;
  try {
    fit = fitRegression(x, dx, usedLag, usedLag);
  } catch (error) {
    if (error instanceof OlsError) throw new AdfError(ADF_FIT_ERROR);
    throw error;
  }
  // Column 1 is the lagged level yₜ₋₁, so its t-value is the ADF statistic.
  const statistic = fit.coefficients[1] / fit.standardErrors[1];
  if (!Number.isFinite(statistic)) throw new AdfError(ADF_FIT_ERROR);

  const pValue = mackinnonP(statistic);
  return {
    d,
    statistic,
    pValue,
    usedLag,
    nobs: fit.nobs,
    criticalValues: mackinnonCrit(fit.nobs),
    isStationary: pValue < ADF_SIGNIFICANCE,
  };
}

// Tests d = 0, 1, … maxD and stops at the first stationary result; otherwise d is maxD.
export function suggestDifferencing(values: number[], maxD = ADF_MAX_D): DifferencingSuggestion {
  const results: AdfResult[] = [];
  for (let d = 0; d <= maxD; d++) {
    const result = adfTest(values, d);
    results.push(result);
    if (result.isStationary) return { d, results };
  }
  return { d: maxD, results };
}

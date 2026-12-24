import "server-only";
import { suggestDifferencing } from "@/lib/arima/adf";
import { fitArima, type ArimaFit, type ArimaOrder, type FitSummary } from "@/lib/arima/fit";

// Automatic (AICc) mode: d from the ADF test, then a grid of (p, q) picked by the lowest AICc.

export const AUTO_MAX_P = 3;
export const AUTO_MAX_Q = 3;

export interface OrderSelection {
  order: ArimaOrder;
  summary: FitSummary | null;
  aicc: number;
  candidatesTried: number;
}

interface Candidate {
  order: ArimaOrder;
  summary: FitSummary | null;
  aicc: number;
}

// Estimated parameters: AR + MA terms, σ², and the mean when the series isn't differenced.
export const parameterCount = ({ p, d, q }: ArimaOrder) => p + q + 1 + (d === 0 ? 1 : 0);

// Corrected AIC over n = N − d effective observations; null when n − k − 1 ≤ 0 or not finite.
export function computeAicc(logLik: number, order: ArimaOrder, observations: number): number | null {
  const n = observations - order.d;
  const k = parameterCount(order);
  if (n - k - 1 <= 0) return null;
  const aicc = -2 * logLik + 2 * k + (2 * k * (k + 1)) / (n - k - 1);
  return Number.isFinite(aicc) ? aicc : null;
}

// Gaussian log-likelihood from the one-step error variance, for fits whose summary can't be read.
export function approximateLogLik(sigma2: number, order: ArimaOrder, observations: number): number {
  const n = observations - order.d;
  return (-n / 2) * (Math.log(2 * Math.PI * sigma2) + 1);
}

function candidateLogLik({ model, summary }: ArimaFit, order: ArimaOrder, observations: number): number {
  if (summary) return summary.logLik;
  const [, errors] = model.predict(1);
  return approximateLogLik(errors[0], order, observations);
}

// Null when the fit throws or gives non-finite values.
function tryCandidate(values: number[], order: ArimaOrder): Candidate | null {
  if (computeAicc(0, order, values.length) === null) return null;
  let fit: ArimaFit;
  try {
    fit = fitArima(values, order);
  } catch {
    return null;
  }
  try {
    const aicc = computeAicc(candidateLogLik(fit, order, values.length), order, values.length);
    return aicc === null ? null : { order, summary: fit.summary, aicc };
  } catch {
    return null;
  } finally {
    fit.model.destroy();
  }
}

const isBetter = (candidate: Candidate, best: Candidate | null) =>
  !best ||
  candidate.aicc < best.aicc ||
  (candidate.aicc === best.aicc && candidate.order.p + candidate.order.q < best.order.p + best.order.q);

// Throws when no candidate fits the series (or the ADF test can't run on it).
export function selectOrder(values: number[]): OrderSelection {
  const { d } = suggestDifferencing(values);
  let best: Candidate | null = null;
  let candidatesTried = 0;

  for (let p = 0; p <= AUTO_MAX_P; p++) {
    for (let q = 0; q <= AUTO_MAX_Q; q++) {
      const candidate = tryCandidate(values, { p, d, q });
      if (!candidate) continue;
      candidatesTried++;
      if (isBetter(candidate, best)) best = candidate;
    }
  }

  if (!best) throw new Error(`No ARIMA(p,${d},q) candidate could fit this series`);
  return { ...best, candidatesTried };
}

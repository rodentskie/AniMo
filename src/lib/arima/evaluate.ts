import "server-only";
import { forecast, type ArimaOrder } from "@/lib/arima/forecast";
import { mae, mape, rmse } from "@/lib/arima/metrics";
import type { Series } from "@/lib/arima/series";
import type { EvaluationMetrics, EvaluationPointRow } from "@/types/evaluation";

export interface SeriesEvaluation extends EvaluationMetrics {
  trainFrom: number;
  trainTo: number;
  points: EvaluationPointRow[];
}

// Fit on the first n − testSize values and forecast the held-out last testSize years.
// Throws when the model can't fit the training values.
export function evaluateSeries(series: Series, order: ArimaOrder, testSize: number): SeriesEvaluation {
  const split = series.values.length - testSize;
  const trainValues = series.values.slice(0, split);
  const actual = series.values.slice(split);
  const trainTo = series.years[split - 1];

  const predicted = forecast(trainValues, trainTo, order, testSize).points.map((point) => point.value);

  return {
    trainFrom: series.years[0],
    trainTo,
    mae: mae(actual, predicted),
    rmse: rmse(actual, predicted),
    mape: mape(actual, predicted),
    points: actual.map((value, i) => ({ year: series.years[split + i], actual: value, predicted: predicted[i] })),
  };
}

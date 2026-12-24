import "server-only";
import { fitArima, type ArimaOrder, type FitSummary } from "@/lib/arima/fit";

export type { ArimaOrder } from "@/lib/arima/fit";

const Z_95 = 1.96;

export interface ForecastPoint {
  year: number;
  value: number;
  lower: number;
  upper: number;
}

export interface Forecast {
  points: ForecastPoint[];
  summary: FitSummary | null;
}

export function forecast(
  values: number[],
  lastYear: number,
  order: ArimaOrder,
  horizon: number,
): Forecast {
  const { model, summary } = fitArima(values, order);

  try {
    const [pred, errors] = model.predict(horizon);

    const points = pred.map((value, i) => {
      const margin = Z_95 * Math.sqrt(errors[i]);
      if (!Number.isFinite(value) || !Number.isFinite(margin)) {
        throw new Error(
          `ARIMA(${order.p},${order.d},${order.q}) failed to fit this series`,
        );
      }
      return {
        year: lastYear + i + 1,
        value,
        lower: Math.max(0, value - margin),
        upper: value + margin,
      };
    });
    return { points, summary };
  } finally {
    model.destroy();
  }
}

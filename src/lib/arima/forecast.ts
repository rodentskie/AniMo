import "server-only";
import ARIMA from "arima";

const Z_95 = 1.96;

export interface ArimaOrder {
  p: number;
  d: number;
  q: number;
}

export interface ForecastPoint {
  year: number;
  value: number;
  lower: number;
  upper: number;
}

export function forecast(
  values: number[],
  lastYear: number,
  order: ArimaOrder,
  horizon: number,
): ForecastPoint[] {
  const model = new ARIMA({ ...order, verbose: false });

  try {
    const [pred, errors] = model.train(values).predict(horizon);

    return pred.map((value, i) => {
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
  } finally {
    model.destroy();
  }
}

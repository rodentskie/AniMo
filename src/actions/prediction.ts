"use server";

import { revalidatePath } from "next/cache";
import type { SeriesIrrigation } from "@/generated/prisma/enums";
import { forecast, type ArimaOrder, type ForecastPoint } from "@/lib/arima/forecast";
import { getOutlook } from "@/lib/arima/outlook";
import { loadSeries } from "@/lib/arima/series";
import { checkSeriesSelection } from "@/lib/arima/validate";
import { authorize, PERMISSION_DENIED_ERROR } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "@/types/location";
import {
  runPredictionSchema,
  type RunPredictionInput,
  type RunPredictionResult,
} from "@/types/prediction";

const PREDICTION_PATH = "/prediction";
const NO_ACTIVE_MODEL_ERROR = "No active model. Ask an admin to set one in Settings.";
const INACTIVE_LOCATION_ERROR = "Select an active province";
const FIT_ERROR = "The model could not fit this data. Try another model.";
const GENERIC_ERROR = "Something went wrong. Please try again.";

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

interface SavePredictionInput {
  modelId: string;
  locationId: string;
  irrigation: SeriesIrrigation;
  firstActualYear: number;
  lastActualYear: number;
  horizon: number;
  createdById: string;
  values: number[];
  points: ForecastPoint[];
}

// Null when the model can't fit the values.
function tryForecast(values: number[], lastYear: number, order: ArimaOrder, horizon: number): ForecastPoint[] | null {
  try {
    return forecast(values, lastYear, order, horizon);
  } catch (error) {
    console.error(error);
    return null;
  }
}

// Predictions aren't audited, so this is a plain nested create, not a withAuditUser transaction.
async function savePrediction({ values, points, ...fields }: SavePredictionInput): Promise<string> {
  const historicalAvg = mean(values);
  const prediction = await prisma.prediction.create({
    data: {
      ...fields,
      historicalAvg: historicalAvg.toFixed(2),
      outlook: getOutlook(historicalAvg, mean(points.map((point) => point.value))),
      points: {
        create: points.map((point) => ({
          year: point.year,
          production: point.value.toFixed(2),
          lowerBound: point.lower.toFixed(2),
          upperBound: point.upper.toFixed(2),
        })),
      },
    },
    select: { id: true },
  });
  return prediction.id;
}

export async function runPrediction(input: RunPredictionInput): Promise<ActionResult<RunPredictionResult>> {
  const user = await authorize("prediction:Run");
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = runPredictionSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { locationId, irrigation, horizon, fromYear, toYear } = parsed.data;
  const selection = { from: fromYear, to: toYear };

  try {
    const [model, location] = await Promise.all([
      prisma.arimaModel.findFirst({ where: { isActive: true }, select: { id: true, p: true, d: true, q: true } }),
      prisma.location.findFirst({ where: { id: locationId, isActive: true }, select: { id: true } }),
    ]);
    if (!model) return { success: false, error: NO_ACTIVE_MODEL_ERROR };
    if (!location) return { success: false, error: INACTIVE_LOCATION_ERROR };

    const series = await loadSeries(locationId, irrigation, selection);
    const seriesError = checkSeriesSelection(selection, series.dataRange, series);
    if (seriesError) return { success: false, error: seriesError };

    const firstActualYear = series.years[0];
    const lastActualYear = series.years[series.years.length - 1];
    const points = tryForecast(series.values, lastActualYear, { p: model.p, d: model.d, q: model.q }, horizon);
    if (!points) return { success: false, error: FIT_ERROR };

    const predictionId = await savePrediction({
      modelId: model.id,
      locationId,
      irrigation,
      firstActualYear,
      lastActualYear,
      horizon,
      createdById: user.id,
      values: series.values,
      points,
    });

    revalidatePath(PREDICTION_PATH);
    return { success: true, data: { predictionId } };
  } catch (error) {
    console.error(error);
    return { success: false, error: GENERIC_ERROR };
  }
}

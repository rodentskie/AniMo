"use server";

import { revalidatePath } from "next/cache";
import type { ParamSelection, SeriesIrrigation } from "@/generated/prisma/enums";
import { AdfError } from "@/lib/arima/adf";
import { evaluateSeries } from "@/lib/arima/evaluate";
import type { FitSummary } from "@/lib/arima/fit";
import { forecast, type ArimaOrder, type Forecast } from "@/lib/arima/forecast";
import { getOutlook } from "@/lib/arima/outlook";
import { computeAicc, selectOrder } from "@/lib/arima/select";
import { loadSeries, MIN_YEARS, type Series } from "@/lib/arima/series";
import { checkSeriesSelection } from "@/lib/arima/validate";
import { authorize, PERMISSION_DENIED_ERROR } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { TEST_SIZE } from "@/types/evaluation";
import type { ActionResult } from "@/types/location";
import {
  runPredictionSchema,
  type PredictionParamsInput,
  type RunMetrics,
  type RunPredictionInput,
  type RunPredictionResult,
} from "@/types/prediction";

const PREDICTION_PATH = "/prediction";
const NO_ACTIVE_MODEL_ERROR = "No active model. Choose Automatic or Manual, or ask an admin to set one in Settings.";
const INACTIVE_LOCATION_ERROR = "Select an active province";
const FIT_ERROR = "The model could not fit this data. Try other parameters.";
const AUTO_FIT_ERROR = "No candidate model could fit this data. Try Manual parameters.";
const GENERIC_ERROR = "Something went wrong. Please try again.";

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

interface ResolvedOrder {
  order: ArimaOrder;
  selection: ParamSelection;
  modelId: string | null;
  // Automatic mode only: the selection's AICc (approximate when the summary couldn't be read).
  aicc: number | null;
  candidatesTried: number | null;
}

interface SavePredictionInput {
  locationId: string;
  irrigation: SeriesIrrigation;
  firstActualYear: number;
  lastActualYear: number;
  horizon: number;
  createdById: string;
  values: number[];
  resolved: ResolvedOrder;
  result: Forecast;
  metrics: RunMetrics;
}

type Resolution = { ok: true; resolved: ResolvedOrder } | { ok: false; error: string };

async function resolveOrder(params: PredictionParamsInput, values: number[]): Promise<Resolution> {
  if (params.mode === "MANUAL") {
    const { p, d, q } = params;
    return { ok: true, resolved: { order: { p, d, q }, selection: "MANUAL", modelId: null, aicc: null, candidatesTried: null } };
  }
  if (params.mode === "ACTIVE_MODEL") {
    const model = await prisma.arimaModel.findFirst({ where: { isActive: true }, select: { id: true, p: true, d: true, q: true } });
    if (!model) return { ok: false, error: NO_ACTIVE_MODEL_ERROR };
    const { id, ...order } = model;
    return { ok: true, resolved: { order, selection: "ACTIVE_MODEL", modelId: id, aicc: null, candidatesTried: null } };
  }
  try {
    const { order, aicc, candidatesTried } = selectOrder(values);
    return { ok: true, resolved: { order, selection: "AUTO_AICC", modelId: null, aicc, candidatesTried } };
  } catch (error) {
    if (error instanceof AdfError) return { ok: false, error: error.message };
    console.error(error);
    return { ok: false, error: AUTO_FIT_ERROR };
  }
}

// Null when the model can't fit the values.
function tryForecast(values: number[], lastYear: number, order: ArimaOrder, horizon: number): Forecast | null {
  try {
    return forecast(values, lastYear, order, horizon);
  } catch (error) {
    console.error(error);
    return null;
  }
}

// Holdout metrics for the run's order; null when the series is too short or the holdout fit fails.
function runMetrics(series: Series, order: ArimaOrder, aicc: number | null): RunMetrics {
  const empty: RunMetrics = { aicc, testSize: null, mae: null, rmse: null, mape: null };
  if (series.values.length < MIN_YEARS + TEST_SIZE) return empty;
  try {
    const { mae, rmse, mape } = evaluateSeries(series, order, TEST_SIZE);
    return { aicc, testSize: TEST_SIZE, mae, rmse, mape };
  } catch (error) {
    console.error(error);
    return empty;
  }
}

function summaryFields(summary: FitSummary | null) {
  if (!summary) return { coefficients: undefined, sigma2: null, logLik: null, aic: null };
  const { ar, ma, mean, sigma2, logLik, aic } = summary;
  return { coefficients: { ar, ma, mean }, sigma2, logLik, aic };
}

// Predictions aren't audited, so this is a plain nested create, not a withAuditUser transaction.
async function savePrediction({ values, resolved, result, metrics, ...fields }: SavePredictionInput): Promise<string> {
  const historicalAvg = mean(values);
  const prediction = await prisma.prediction.create({
    data: {
      ...fields,
      ...resolved.order,
      ...summaryFields(result.summary),
      ...metrics,
      modelId: resolved.modelId,
      selection: resolved.selection,
      candidatesTried: resolved.candidatesTried,
      historicalAvg: historicalAvg.toFixed(2),
      outlook: getOutlook(historicalAvg, mean(result.points.map((point) => point.value))),
      points: {
        create: result.points.map((point) => ({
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
  const { locationId, irrigation, horizon, fromYear, toYear, params } = parsed.data;
  const selection = { from: fromYear, to: toYear };

  try {
    const location = await prisma.location.findFirst({ where: { id: locationId, isActive: true }, select: { id: true } });
    if (!location) return { success: false, error: INACTIVE_LOCATION_ERROR };

    const series = await loadSeries(locationId, irrigation, selection);
    const seriesError = checkSeriesSelection(selection, series.dataRange, series);
    if (seriesError) return { success: false, error: seriesError };

    const resolution = await resolveOrder(params, series.values);
    if (!resolution.ok) return { success: false, error: resolution.error };
    const { resolved } = resolution;

    const lastActualYear = series.years[series.years.length - 1];
    const result = tryForecast(series.values, lastActualYear, resolved.order, horizon);
    if (!result) return { success: false, error: FIT_ERROR };

    const aicc = result.summary
      ? computeAicc(result.summary.logLik, resolved.order, series.values.length)
      : resolved.aicc;
    const predictionId = await savePrediction({
      locationId,
      irrigation,
      firstActualYear: series.years[0],
      lastActualYear,
      horizon,
      createdById: user.id,
      values: series.values,
      resolved,
      result,
      metrics: runMetrics(series, resolved.order, aicc),
    });

    revalidatePath(PREDICTION_PATH);
    return { success: true, data: { predictionId } };
  } catch (error) {
    console.error(error);
    return { success: false, error: GENERIC_ERROR };
  }
}

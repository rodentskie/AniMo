"use server";

import { revalidatePath } from "next/cache";
import { evaluateSeries, type SeriesEvaluation } from "@/lib/arima/evaluate";
import { loadSeries, MIN_YEARS } from "@/lib/arima/series";
import { checkSeriesSelection } from "@/lib/arima/validate";
import { authorize, PERMISSION_DENIED_ERROR } from "@/lib/guards";
import { prisma } from "@/lib/prisma";
import { runEvaluationSchema, type RunEvaluationInput, type RunEvaluationResult } from "@/types/evaluation";
import type { ActionResult } from "@/types/location";

const EVALUATION_PATH = "/evaluation";
const NO_ACTIVE_MODEL_ERROR = "No active model. Ask an admin to set one in Settings.";
const INACTIVE_LOCATION_ERROR = "Select an active province";
const FIT_ERROR = "The model could not fit this data. Try another model.";
const GENERIC_ERROR = "Something went wrong. Please try again.";

export async function runEvaluation(input: RunEvaluationInput): Promise<ActionResult<RunEvaluationResult>> {
  const user = await authorize("evaluation:Run");
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = runEvaluationSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { locationId, irrigation, testSize, fromYear, toYear } = parsed.data;
  const selection = { from: fromYear, to: toYear };

  try {
    const [model, location] = await Promise.all([
      prisma.arimaModel.findFirst({ where: { isActive: true }, select: { id: true, p: true, d: true, q: true } }),
      prisma.location.findFirst({ where: { id: locationId, isActive: true }, select: { id: true } }),
    ]);
    if (!model) return { success: false, error: NO_ACTIVE_MODEL_ERROR };
    if (!location) return { success: false, error: INACTIVE_LOCATION_ERROR };

    const series = await loadSeries(locationId, irrigation, selection);
    const seriesError = checkSeriesSelection(selection, series.dataRange, series, MIN_YEARS + testSize);
    if (seriesError) return { success: false, error: seriesError };

    let result: SeriesEvaluation;
    try {
      result = evaluateSeries(series, { p: model.p, d: model.d, q: model.q }, testSize);
    } catch (error) {
      console.error(error);
      return { success: false, error: FIT_ERROR };
    }

    // model_evaluations is derived data and isn't audited, so no withAuditUser transaction.
    const { mae, rmse, mape, trainFrom, trainTo, points } = result;
    const evaluation = await prisma.modelEvaluation.create({
      data: {
        modelId: model.id,
        locationId,
        irrigation,
        trainFrom,
        trainTo,
        testSize,
        mae,
        rmse,
        mape,
        points: { create: points },
      },
      select: { id: true },
    });

    revalidatePath(EVALUATION_PATH);
    return { success: true, data: { evaluationId: evaluation.id, mae, rmse, mape } };
  } catch (error) {
    console.error(error);
    return { success: false, error: GENERIC_ERROR };
  }
}

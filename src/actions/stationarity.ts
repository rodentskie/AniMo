"use server";

import { AdfError, adfTest } from "@/lib/arima/adf";
import { loadSeries } from "@/lib/arima/series";
import { checkSeriesSelection } from "@/lib/arima/validate";
import { authorize, PERMISSION_DENIED_ERROR } from "@/lib/guards";
import type { ActionResult } from "@/types/location";
import { runAdfTestSchema, type AdfResult, type RunAdfTestInput } from "@/types/stationarity";

const GENERIC_ERROR = "Something went wrong. Please try again.";

// Read-only: the result is a pure function of the series and range, so nothing is stored or audited.
export async function runAdfTest(input: RunAdfTestInput): Promise<ActionResult<AdfResult>> {
  const user = await authorize("prediction:Run");
  if (!user) return { success: false, error: PERMISSION_DENIED_ERROR };

  const parsed = runAdfTestSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { locationId, irrigation, fromYear, toYear, d } = parsed.data;
  const selection = { from: fromYear, to: toYear };

  try {
    const series = await loadSeries(locationId, irrigation, selection);
    const seriesError = checkSeriesSelection(selection, series.dataRange, series);
    if (seriesError) return { success: false, error: seriesError };

    return { success: true, data: adfTest(series.values, d) };
  } catch (error) {
    if (error instanceof AdfError) return { success: false, error: error.message };
    console.error(error);
    return { success: false, error: GENERIC_ERROR };
  }
}

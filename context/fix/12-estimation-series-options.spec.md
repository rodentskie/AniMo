# Fix UI 12 - Estimation Series Options: Horizon, Year Range & Combined Series

## Overview

The prototype's Estimation setup (screen 12) lets users pick a **forecast horizon (1–15 years)**, a **historical start and end year**, and a **"Combined Total (Irrigated + Non-irrigated)"** series. Today the horizon is fixed (`FORECAST_HORIZON = 5`), the whole series is always used, and only one irrigation status can be modelled. This spec adds all three to the prediction and evaluation logic, the schema and the UI.

Tag: **API + schema**. Ref: 12, 15, 33.

Depends on: 06 (estimation layout).

## Requirements

### 1. Schema

A new enum for **modelled series**. `IrrigationStatus` stays as it is for `production_records`, because a record is never "combined".

```prisma
enum SeriesIrrigation {
  IRRIGATED
  NON_IRRIGATED
  COMBINED
}

model Prediction {
  // ...
  irrigation      SeriesIrrigation   // was IrrigationStatus
  firstActualYear Int?               // first year of data used; null for rows created before this change
}

model ModelEvaluation {
  // ...
  irrigation SeriesIrrigation        // was IrrigationStatus
}
```

- Create the migration with `npm run db:migrate -- --create-only --name series_options`, then edit it so existing data is kept:
  ```sql
  ALTER TABLE "predictions" ALTER COLUMN "irrigation" TYPE "SeriesIrrigation" USING "irrigation"::text::"SeriesIrrigation";
  ALTER TABLE "model_evaluations" ALTER COLUMN "irrigation" TYPE "SeriesIrrigation" USING "irrigation"::text::"SeriesIrrigation";
  ```
- Update [database-schema.md](../database-schema.md) (enum, fields, the ARIMA section: combined series and year range).

### 2. Series builder ([series.ts](../../src/lib/arima/series.ts))

- `loadSeries(locationId, irrigation: SeriesIrrigation, range?: { from?: number; to?: number })`.
- **COMBINED** = the sum of `IRRIGATED` + `NON_IRRIGATED` per year. A year is valid only if every irrigation status the location has data for is present that year. Otherwise it counts as a **missing year**, so a partial total never silently looks like a drop.
- The range filters years before validation. `validateSeries` (≥ about 10 years, no gaps) applies to the selected range.
- The historical average for the outlook is computed over the selected range.

### 3. Types & validation

- `src/types/production.ts`: `seriesIrrigationSchema = z.enum(["IRRIGATED", "NON_IRRIGATED", "COMBINED"])` and `SERIES_LABELS` (`COMBINED` → "Combined Total (Irrigated + Non-irrigated)"). Production record forms and imports keep `irrigationSchema`, without `COMBINED`.
- `src/types/prediction.ts`: `FORECAST_HORIZON` stays as the **default**. Add `HORIZON_MIN = 1` and `HORIZON_MAX = 15`.
- `runPredictionSchema`:
  ```ts
  {
    locationId, irrigation: seriesIrrigationSchema,
    horizon: z.int().min(HORIZON_MIN).max(HORIZON_MAX).default(FORECAST_HORIZON),
    fromYear: z.int().optional(), toYear: z.int().optional(),
  }
  ```
  Refine: `fromYear < toYear`. The action also checks that both are inside the series' data range.
- `runEvaluationSchema`: `irrigation: seriesIrrigationSchema`, plus the optional `fromYear`/`toYear`.

### 4. Actions

- [prediction.ts](../../src/actions/prediction.ts) `runPrediction`: use the `horizon` and range from the input and store `horizon` and `firstActualYear`.
- [evaluation.ts](../../src/actions/evaluation.ts) `runEvaluation`: accept `COMBINED` and the range; store `trainFrom` from the range.
- Same `{ success, data, error }` pattern and the same IAM (`prediction:Run`, `evaluation:Run`).

### 5. UI

- **Estimation setup card** (spec 06):
  - Irrigation Status select: Irrigated / Non-irrigated / Combined Total.
  - **Historical Start Year** and **Historical End Year** number inputs side by side. They default to the series' first and last year; changing the location or status resets them.
  - **Estimation Horizon (Future Years: N)**: a Chakra `Slider` from 1 to 15 with marks `1 yr · 5 yrs · 10 yrs · 15 yrs`. Default 5.
  - The table title becomes "Estimated Rice Production Table (Y₁–Yₙ)" for any horizon.
- **Evaluation controls**: the irrigation select gains Combined.
- **Visualizations chart 2** (spec 07): when the filter is "All", show the latest `COMBINED` prediction.
- **Reports / Interpretation** (specs 09, 11): show `SERIES_LABELS` and "Historical Dataset Summary" from `firstActualYear` (or the series start for old rows) to `lastActualYear`.
- URL params that accepted `irrigation` (prediction, reports, visualizations) also accept `COMBINED`.

### Feature flag

- Set `seriesOptions` to shipped in `src/lib/features.ts` (spec 10), so the About, Guide and FAQ text that mentions this feature appears.

## Acceptance

- [ ] Existing predictions and evaluations still load after the migration (values cast correctly).
- [ ] A combined series with a missing irrigation year is rejected with a clear "missing years" message.
- [ ] Horizon 1 and 15 both work, and the chart and table adapt.
- [ ] A year range shorter than the minimum is rejected with a friendly toast.
- [ ] `npm run db:status` is clean.

## Files

- **Changed:** `prisma/schema.prisma` + new migration, `src/lib/arima/series.ts`, `src/types/{production,prediction,evaluation}.ts`, `src/actions/{prediction,evaluation}.ts`, `src/components/prediction/PredictionControls.tsx`, `src/components/evaluation/EvaluationControls.tsx`, pages that read `irrigation` params, `context/database-schema.md`

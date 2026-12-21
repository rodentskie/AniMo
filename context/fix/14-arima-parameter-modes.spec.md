# Fix UI 14 - ARIMA Parameter Modes (Automatic AICc / Manual), Fitted Parameters & Run Metrics

## Overview

The prototype's Estimation page has an **ARIMA Parameter Configuration** toggle: **Automatic (AICc)** or **Manual (p, d, q)** (screen 12). Its results show a KPI row with **AIC/AICc, MAE, RMSE and MAPE** for the run (screens 12, 13). Today a prediction always uses the **active model** from Settings, and metrics exist only on the Evaluation page. This spec adds:

1. Three parameter modes per run: **Automatic (AICc)**, **Manual**, **Active model**.
2. The **fitted parameters** of every run (coefficients, mean, σ², log-likelihood, AIC/AICc), as in the prototype's "Fitted Parameters" line.
3. Holdout metrics computed and saved with every prediction.

Tag: **API + schema**. Ref: 12, 13, 27, 31.

Depends on: 12 (series options), 13 (ADF → `d` for automatic mode).

## Requirements

### 1. Schema

```prisma
enum ParamSelection {
  ACTIVE_MODEL
  MANUAL
  AUTO_AICC
}

model Prediction {
  // ...
  modelId   String?                 // was required; null for MANUAL / AUTO_AICC
  p         Int
  d         Int
  q         Int
  selection ParamSelection @default(ACTIVE_MODEL)
  coefficients Json?                // { ar: number[], ma: number[], mean: number }; null when the summary can't be read
  sigma2    Float?                  // innovation variance of the fit
  logLik    Float?
  aic       Float?
  aicc      Float?
  testSize  Int?                    // holdout years used for the run metrics
  mae       Float?
  rmse      Float?
  mape      Float?

  model ArimaModel? @relation(fields: [modelId], references: [id], onDelete: Restrict)
}
```

- `--create-only` migration, edited to keep existing rows: add `p`, `d`, `q` as nullable, then backfill with
  `UPDATE predictions SET p = m.p, d = m.d, q = m.q FROM arima_models m WHERE m.id = predictions."modelId";`
  then set them `NOT NULL`, and make `modelId` nullable.
- Every reader of `prediction.model.p/d/q` switches to `prediction.p/d/q` (prediction page, visualizations, reports, interpretation, `formatModelLabel`).
- Update [database-schema.md](../database-schema.md): fields, enum, and the ARIMA section ("`ArimaModel` is the default configuration; a run may use automatic or manual orders").

### 2. Fit summary (`src/lib/arima/fit.ts`, `server-only`)

The `arima` package's JS API only offers `train`, `predict` and `destroy`. But with `verbose: true`, the WASM library prints a full fit summary through `console.log` during `train()`. We checked this with `arima@0.2.8`:

```
Coefficients        Value               Standard Error
AR1              0.0758251           -nan
MA1              -0.0650331          -nan
MEAN             0
SIGMA^2          28.9784
ESTIMATION METHOD : CSS-MLE
Log Likelihood : -65.1564
AIC criterion : 136.313
```

- `fitArima(values, order)` → `{ model, summary: FitSummary | null }`:
  - Create the model with `verbose: true`. **Replace `console.log` only for the synchronous `train()` call** (restore it in `finally`), collect the lines, and don't print them.
  - Parse them with anchored regexes: `^AR(\d+)\s+(-?[\d.e+-]+)`, `^MA(\d+)…`, `^MEAN\s+…`, `^SIGMA\^2\s+…`, `^Log Likelihood : …`, `^AIC criterion : …`.
  - `FitSummary = { ar: number[]; ma: number[]; mean: number; sigma2: number; logLik: number; aic: number }`.
  - If anything can't be parsed or isn't finite, return `summary: null`, log a warning once, and let the run continue.
- Standard errors are printed as `-nan` by the library, so they are **not** stored or shown.
- [forecast.ts](../../src/lib/arima/forecast.ts) and [evaluate.ts](../../src/lib/arima/evaluate.ts) use `fitArima`, so each run fits only once.
- Pin `arima` to the exact version in `package.json` (`"arima": "0.2.8"`), because the format of the printed summary isn't a documented API. A fixture check, `scripts/check-arima-summary.ts` (run with `npx tsx`), fits a known series and checks that every field parses.

### 3. Automatic selection (`src/lib/arima/select.ts`, `server-only`)

1. `d` comes from `suggestDifferencing` (spec 13).
2. Candidates: `p ∈ 0..3`, `q ∈ 0..3` (16 fits). Skip a candidate when the fit throws or gives non-finite values.
3. For each fit, with `n = N − d` (effective observations) and `k = p + q + 1` (σ²) `+ 1` when `d = 0` (mean):
   - **exact** (summary parsed): `logL` from the summary.
   - **fallback** (summary `null`): `σ² = errors[0]` from `predict(1)`, and `logL = −n/2 · (ln(2π·σ²) + 1)`.
   - `AICc = −2·logL + 2k + 2k(k+1)/(n − k − 1)` (skip when `n − k − 1 ≤ 0`).
4. Pick the lowest AICc. Ties go to the smaller `p + q`.
5. Return `{ order, summary, aicc, candidatesTried }`. Always `destroy()` every model.

Candidate ranges are constants (`AUTO_MAX_P = 3`, `AUTO_MAX_Q = 3`). For Manual and Active-model runs, the AICc is also computed from the summary when it's available.

### 4. Run metrics

- After choosing the order, `runPrediction` also runs `evaluateSeries` ([evaluate.ts](../../src/lib/arima/evaluate.ts)) with `TEST_SIZE` (3) on the same series and range, and saves `testSize`, `mae`, `rmse` and `mape` on the prediction.
- If the series is too short for a holdout, the metrics stay `null` and the prediction still runs.
- `ModelEvaluation` and the Evaluation page are unchanged. They are the "official" evaluation for saved models.

### 5. Action input

```ts
const paramsSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("AUTO_AICC") }),
  z.object({ mode: z.literal("ACTIVE_MODEL") }),
  z.object({
    mode: z.literal("MANUAL"),
    p: z.int().min(0).max(5),
    d: z.int().min(0).max(2),
    q: z.int().min(0).max(5),
  }),
]);
// runPredictionSchema gets: params: paramsSchema.default({ mode: "AUTO_AICC" })
```

- `ACTIVE_MODEL` fails with a friendly error when no model is active.
- IAM unchanged: `prediction:Run` covers all modes. Managing saved models stays `model:*` in Settings.

### 6. UI (Estimation page)

- **ARIMA Parameter Configuration** (replaces spec 06's read-only box): a segmented control **Automatic (AICc) | Manual | Active model**. "Active model" is hidden when none is active.
  - Automatic: explainer "Automatic mode runs the ADF stationarity test to determine **d**, then evaluates candidate **(p, d, q)** models and selects the one with the lowest corrected Akaike Information Criterion (AICc)."
  - Manual: three number inputs **p (AR)**, **d (Differencing)**, **q (MA)**, each with a `?` tooltip.
  - Active model: shows `ARIMA(p,d,q)` + "from Settings → Models".
- **KPI row** (results, replaces spec 06's KPI row): **AICc** · **MAE** · **RMSE** · **MAPE** (monospace; "—" when null), with a caption "Holdout: last {testSize} years".
- **Fitted Parameters** line under the chart (screen 12): "**Fitted Parameters:** Constant = 32092.9838 · AR = [0.0758] · MA = [-0.0022, -0.9778] · σ² = 28.98 · Log-likelihood = −65.16 · AIC = 136.31 · AICc = 137.02" (monospace values, 4 decimals for coefficients). Empty AR/MA lists are left out. In Automatic mode, add "· selected from {candidatesTried} candidates". If the summary is `null`: "Fitted coefficients unavailable for this run."
- **Interpretation sentence** (spec 06) starts with "Using ARIMA(p,d,q), …".
- The chart legend and subtitle use the run's order. Reports (spec 09) show the selection mode in the "ARIMA Parameters" tile (e.g. `ARIMA(0, 1, 2) · Automatic`) and add a **Fitted Parameters** table (coefficient · value, plus σ², log-likelihood, AIC, AICc).
- Set the `paramModes` feature flag in `src/lib/features.ts` (spec 10) to shipped.

## Acceptance

- [ ] Old predictions keep their p, d, q after the migration and render as before.
- [ ] Automatic mode returns a valid order for a typical 25+ year series in under 2s.
- [ ] Manual inputs are validated (client and server).
- [ ] `scripts/check-arima-summary.ts` passes. The server logs contain no ARIMA summary output.
- [ ] With the parser forced to fail, the run still succeeds (approximate AICc, "coefficients unavailable").
- [ ] The KPI values match the Evaluation page when the same order and test size are used.

## Files

- **New:** `src/lib/arima/{fit,select}.ts`, `scripts/check-arima-summary.ts`, migration
- **Changed:** `package.json` (pin `arima`), `prisma/schema.prisma`, `src/lib/arima/{forecast,evaluate}.ts`, `src/actions/prediction.ts`, `src/types/prediction.ts`, `src/lib/page-options.ts`, `src/components/prediction/*`, report/visualization/interpretation readers, `context/database-schema.md`

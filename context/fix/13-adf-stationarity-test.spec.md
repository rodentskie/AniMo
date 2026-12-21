# Fix UI 13 - ADF Stationarity Test

## Overview

Add the **Augmented Dickey-Fuller (ADF) unit-root test** that the prototype shows on the Estimation page ("Test Stationarity (ADF)", "2. ADF Stationarity Test (d = 0) · Non-stationary", "Apply Differencing & Retest"), in the report, in the pipeline and in the guide. The result is computed on demand and **not stored**: it's a pure function of the series and the year range.

Tag: **API** (new action + statistics code; no schema change). Ref: 2, 4, 12, 13, 15, 27, 31.

Depends on: 06 (estimation layout), 12 (series range / combined).

## Requirements

### 1. Statistics (`src/lib/arima/adf.ts`, `server-only`)

```ts
interface AdfResult {
  d: number;               // differencing applied before the test
  statistic: number;       // t-stat on γ
  pValue: number;
  usedLag: number;
  nobs: number;            // effective observations
  criticalValues: { "1%": number; "5%": number; "10%": number };
  isStationary: boolean;   // pValue < 0.05
}

adfTest(values: number[], d = 0): AdfResult
suggestDifferencing(values: number[], maxD = 2): { d: number; results: AdfResult[] }
```

- Difference the series `d` times, then run the regression with a **constant only** (statsmodels `regression="c"`):
  `Δyₜ = α + γ·yₜ₋₁ + Σᵢ₌₁..ₖ βᵢ·Δyₜ₋ᵢ + εₜ`
- **Lag selection:** `maxlag = floor(12·(n/100)^¼)`, capped so at least 5 degrees of freedom remain. Pick `k ∈ [0, maxlag]` by minimum AIC on a common sample, then refit on the full sample for that `k`. This is the same as statsmodels `autolag="AIC"`.
- **OLS:** small dense normal-equation solver (Gaussian elimination with partial pivoting) in `src/lib/arima/ols.ts`. No new dependency.
- **Critical values:** MacKinnon (2010) response surface. **p-value:** MacKinnon (1994) approximation. Port both, for the constant-only case, from statsmodels `statsmodels/tsa/adfvalues.py` (BSD-3-Clause). Keep its license notice in the file header and copy the constants exactly.
- `suggestDifferencing`: test at d = 0, 1, 2 and stop at the first stationary result. If none is stationary, return `maxD` and `isStationary: false`.
- Throw a typed error when the series is too short for the regression.

### 2. Action

`src/actions/stationarity.ts` → `runAdfTest(input)`:

```ts
const runAdfTestSchema = z.object({
  locationId: z.cuid(),
  irrigation: seriesIrrigationSchema,
  fromYear: z.int().optional(),
  toYear: z.int().optional(),
  d: z.int().min(0).max(2).default(0),
});
```

- Permission: `prediction:Run` (the test is part of running an estimation; Viewer has it).
- Loads the series with `loadSeries` (spec 12) and returns `ActionResult<AdfResult>`. Read-only: no DB writes and no audit.

### 3. Estimation page UI (screens 12, 13)

- A **Test Stationarity (ADF)** button (outline) beside **▷ Run Estimation** in the setup card.
- A new card **"2. ADF Stationarity Test (d = N)"** under the setup card (left column), shown after a test:
  - Status badge at the right: **Stationary** (forest, check icon) or **Non-stationary** (gold, warning icon).
  - Subtitle: "Augmented Dickey-Fuller unit-root test · {nobs} effective obs · {usedLag} lag(s)".
  - Tiles (monospace): ADF Statistic · p-value · Critical 1% · Critical 5% · Critical 10%.
  - Interpretation: "The ADF statistic (‑2.41) is above the 5% critical value (‑2.99), p = 0.14 → the series has a unit root (non-stationary)." Or the stationary wording.
  - **Apply Differencing & Retest** (shown when non-stationary and d < 2): reruns with `d + 1`. In Manual mode (spec 14) it also sets the `d` input.
- The result is cleared when the location, status or range changes.

### 4. Elsewhere

- **Report** (spec 09): a "Stationarity Diagnostics (ADF)" section with the `suggestDifferencing` results for the prediction's series and range, computed while the server renders the report.
- **Home pipeline** (spec 03): add the stage **"ADF Stationarity Test"** after Data Preparation (7 stages, "Stage 0N of 07").
- **Guide** (spec 10): add card "How to Interpret ADF Stationarity Results". **Tour** (spec 20) step 6 mentions the ADF test.
- **About → Methodology** (spec 10): ADF step.

### 5. Verification

- The repo has no test runner. Add `scripts/check-adf.ts` (run with `npx tsx scripts/check-adf.ts`). It runs `adfTest` on 2 fixture series (one trending, one stationary) and compares the statistic, p-value and critical values with reference values from statsmodels `adfuller(x, regression="c", autolag="AIC")`, recorded in the script. Tolerance: `1e-3`.

### Feature flag

- Set `adf` to shipped in `src/lib/features.ts` (spec 10), so the About, Guide and FAQ text that mentions this feature appears.

## Acceptance

- [ ] `scripts/check-adf.ts` passes.
- [ ] A trending production series is non-stationary at d = 0, and Apply Differencing reaches a stationary result (or shows "still non-stationary at d = 2").
- [ ] Too-short series show a friendly error, not a crash.

## Files

- **New:** `src/lib/arima/{adf,ols,adf-values}.ts`, `src/actions/stationarity.ts`, `src/types/stationarity.ts`, `src/components/prediction/AdfResultCard.tsx`, `scripts/check-adf.ts`
- **Changed:** `src/components/prediction/PredictionControls.tsx`, report components (spec 09), `src/components/home/PipelineStages.tsx`, `src/lib/{guide-content,about-content,tour-steps}.ts`, `context/database-schema.md` (ARIMA section)

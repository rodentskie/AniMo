# Fix UI 06 - Estimation Page Restyle

## Overview

Re-lay out `/prediction` (labelled **Estimation** in the nav) like the prototype's "ARIMA Studio": a sticky setup panel on the left and results on the right (KPI row, forecast chart, interpretation sentence, estimates table, outlook cards). It uses the same `runPrediction` action and the same data.

Tag: **UI**. Ref: 12, 13.

Depends on: 01 (theme), 02 (nav label).

## Requirements

### 1. Layout

- Breadcrumb "Home / ARIMA Estimation". Title "ARIMA-Based Estimation" and a subtitle.
- `lg`: 2 columns (about 1/3 setup, 2/3 results); the setup card is `position: sticky`. Below `lg`: stacked.

### 2. Setup card "1. Estimation Setup" (left)

Restyle [PredictionControls.tsx](../../src/components/prediction/PredictionControls.tsx).

- Location select and Irrigation Status select (same options as today).
- An **ARIMA Parameter Configuration** box (read-only): the active model `ARIMA(p, d, q)` in monospace, with three chips **p (AR)**, **d (Differencing)** and **q (MA)**, each with a `?` tooltip explaining it. Note: "Model parameters are managed in Settings → Models." (with a link if the user can see Settings).
- **▷ Run Estimation** (solid forest, full width). Same action and pending state as today.
- Added later, on top of this layout:
  - Horizon slider, historical start/end year and "Combined" irrigation → [spec 12](12-estimation-series-options.spec.md)
  - **Test Stationarity (ADF)** button + ADF result card → [spec 13](13-adf-stationarity-test.spec.md)
  - Automatic (AICc) / Manual toggle, which replaces this read-only box → [spec 14](14-arima-parameter-modes.spec.md)

### 3. Results column (right)

- **KPI row**: 4 small cards (label muted, value monospace):
  Model `ARIMA(p,d,q)` · Last Actual Year · First Estimate (MT, Y₁) · Final Estimate (MT, Yₙ).
  [Spec 14](14-arima-parameter-modes.spec.md) replaces this row with the prototype's AICc / MAE / RMSE / MAPE row, once runs save metrics.
- **Forecast chart** ([ForecastChart.tsx](../../src/components/prediction/ForecastChart.tsx)) restyled:
  - Actual = solid forest with dots. Estimate = dashed gold with dots. 95% interval = light gold band. A dashed vertical line at the last actual year.
  - Legend at the bottom: 95% Confidence Interval · ARIMA Estimated Production (MT) · Historical Production (MT).
  - Y-axis in `k` (e.g. `650k`).
- **Interpretation sentence** under the chart: "Using ARIMA(p,d,q), estimated production starts at **X MT** in **Y₁** and reaches **Z MT** by **Yₙ**." Built from the existing points (helper in `src/lib/outlook-text.ts`).
- **Estimated Rice Production Table (Y₁–Yₙ)** ([ForecastTable.tsx](../../src/components/prediction/ForecastTable.tsx)): Estimated Year · Estimated Production (MT) · Lower 95% Bound · Upper 95% Bound, all monospace and right-aligned.
- **Production Outlook** and **Planting Decision Support** cards: kept, in the new card style (outlook badge uses forest/gold/red by HIGH/MODERATE/LOW).
- Empty state when there is no prediction yet: an illustration or icon + "Run an estimation to see results."

## Acceptance

- [ ] The run flow, toasts and IAM (`prediction:Run`) behave exactly as before.
- [ ] The sentence and KPI values match the table.
- [ ] `?` tooltips work on hover, focus and tap.

## Files

- **Changed:** `src/app/prediction/page.tsx`, `src/components/prediction/*` (style/layout), `src/lib/outlook-text.ts` (interpretation sentence helper)

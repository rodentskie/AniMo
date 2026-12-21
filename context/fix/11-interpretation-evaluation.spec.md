# Fix UI 11 - Results & Interpretation Page, Evaluation Restyle

## Overview

The two remaining items in the "Analysis & Guide" menu:

1. **Results & Interpretation** (`/interpretation`), a new page that explains the latest saved estimate for each series in plain language.
2. **Model Evaluation** (`/evaluation`), a restyle of the existing page only.

Tag: **READ** (interpretation) + **UI** (evaluation). Ref: 22 (dropdown only; neither page has its own screenshot).

Depends on: 01 (theme), 02 (dropdown), 06 (interpretation sentence helper).

> ⚠️ If the client doesn't need a separate interpretation page, drop the menu item and skip part 1 ([overview](00-ui-enhancement-overview.spec.md)).

## Requirements

### 1. Results & Interpretation `/interpretation`

- `requirePermission("prediction:Read")`.
- Query: the latest `Prediction` per (active location, irrigation), with points, `historicalAvg`, `outlook` and model. One query.
- Breadcrumb "Home / Results & Interpretation", title, and subtitle "Plain-language ARIMA insights from the latest estimates."
- One card per series (grid, 2 columns on `lg`):
  - Header: location name + irrigation badge + `ARIMA(p,d,q)` (monospace) + "Estimated on ‹date›".
  - **Outlook badge** (Favorable / Moderate / Low, colored with tokens) and the existing outlook text.
  - **Trend:** "Production is expected to rise/fall/stay about the same, from X MT (Y₁) to Z MT (Yₙ)." The direction comes from the first vs the last point, using the same ±5% rule as the outlook constant.
  - **Uncertainty:** "The 95% interval in Yₙ spans A–B MT (±P%)." A wider span means less certainty.
  - **Recommendation:** the existing planting decision text.
  - Links: **View Estimation** → `/prediction?…`, **Open Report** → `/reports?…`.
- Text helpers go in `src/lib/outlook-text.ts`, next to the existing ones.
- Empty state: "No estimations yet. Run one in Estimation."

### 2. Model Evaluation `/evaluation` restyle

- Breadcrumb "Home / Model Evaluation", title, and subtitle "MAE, RMSE and MAPE on a chronological holdout, plus user feedback."
- [MetricCards](../../src/components/evaluation/MetricCards.tsx): 3 KPI cards with a muted label, a big monospace value (MAPE with `%`), and a one-line explanation under each (MAE = average absolute error in MT; RMSE = punishes larger misses; MAPE = average % error).
- [EvaluationControls](../../src/components/evaluation/EvaluationControls.tsx), [EvaluationTable](../../src/components/evaluation/EvaluationTable.tsx): new card/table style, monospace numbers.
- Feedback ([FeedbackAverages](../../src/components/feedback/FeedbackAverages.tsx), [FeedbackForm](../../src/components/feedback/FeedbackForm.tsx)): card style, rating stars in gold.
- No behavior change: `runEvaluation`, `submitFeedback` and IAM stay as they are.

## Acceptance

- [ ] The interpretation numbers match the Estimation page for the same series.
- [ ] The evaluation run and feedback submit work exactly as before.

## Files

- **New:** `src/app/interpretation/page.tsx`, `src/components/interpretation/InterpretationCard.tsx`
- **Changed:** `src/lib/outlook-text.ts`, `src/lib/nav.ts`, `src/app/evaluation/page.tsx`, `src/components/evaluation/*`, `src/components/feedback/*` (style only)

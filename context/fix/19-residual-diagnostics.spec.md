# Fix UI 19 - Residual Diagnostics (Evaluation)

## Overview

The prototype's Model Evaluation module mentions **residual diagnostic plots** and "residual checks" (screens 3, 22). `runEvaluation` already computes holdout points (year, actual, predicted), but it throws them away after the metrics. This spec saves those points and shows residual charts on the Evaluation page and in the report.

Tag: **API + schema**. Ref: 3, 22.

Depends on: 11 (evaluation restyle), 09 (report).

## Requirements

### 1. Schema

```prisma
model EvaluationPoint {
  id           String  @id @default(cuid())
  evaluationId String
  year         Int
  actual       Decimal @db.Decimal(14, 2)
  predicted    Decimal @db.Decimal(14, 2)

  evaluation ModelEvaluation @relation(fields: [evaluationId], references: [id], onDelete: Cascade)

  @@unique([evaluationId, year])
  @@map("evaluation_points")
}
```

- Add `points EvaluationPoint[]` to `ModelEvaluation`. Migration `add_evaluation_points`.
- **Not audited** (derived data, like `model_evaluations`).
- Update [database-schema.md](../database-schema.md): overview, ERD (`model_evaluations ──< evaluation_points`), Not audited list.

### 2. Action

- [evaluation.ts](../../src/actions/evaluation.ts) `runEvaluation`: create the evaluation **with** its points (nested `create`) in the same write. The input and result shape are unchanged (`RunEvaluationResult` may add `points`).

### 3. Evaluation page: "Residual Diagnostics" card

For the selected series' latest evaluation:

- **Actual vs Predicted (holdout):** a line chart; actual solid forest, predicted dashed gold.
- **Residuals by Year:** bars of `actual − predicted`; positive forest, negative red, zero baseline. Tooltip "‹year› · Residual: ±N MT (±P%)".
- **Table:** Year · Actual · Predicted · Residual · % Error (monospace).
- **Summary line:** mean residual (bias): "On average the model **under/over-estimates** by N MT over the last {testSize} years." Plus the largest absolute error and its year.
- Old evaluations without points: "Re-run the evaluation to see residual diagnostics."

### 4. Elsewhere

- **Report** (spec 09): a "Residual Diagnostics" section (the residual bars + summary) when the latest evaluation has points.
- The dropdown subtitle for Model Evaluation becomes "MAE, RMSE, MAPE & residual checks" (spec 02). Home module 5 is renamed **Statistical Model Evaluation** ("… using MAE, RMSE, MAPE, and residual diagnostic plots").

### Feature flag

- Set `residuals` to shipped in `src/lib/features.ts` (spec 10), so the About, Guide and FAQ text that mentions this feature appears.

## Acceptance

- [ ] A new evaluation saves `testSize` points, and the metrics computed from them match the saved MAE/RMSE/MAPE.
- [ ] Deleting an evaluation (cascade from model/location) removes its points.
- [ ] `npm run db:status` is clean.

## Files

- **New:** migration, `src/components/evaluation/{ResidualDiagnostics,ResidualChart}.tsx`
- **Changed:** `prisma/schema.prisma`, `src/actions/evaluation.ts`, `src/types/evaluation.ts`, `src/app/evaluation/page.tsx`, report components, nav/home copy, `context/database-schema.md`

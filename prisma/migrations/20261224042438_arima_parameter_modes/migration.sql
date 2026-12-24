-- A prediction stores its own (p, d, q), how they were chosen, the fit summary and holdout metrics.
-- Edited from the generated migration so existing rows keep their order: p, d, q are added nullable,
-- backfilled from the model each prediction used, then made NOT NULL.

-- CreateEnum
CREATE TYPE "ParamSelection" AS ENUM ('ACTIVE_MODEL', 'MANUAL', 'AUTO_AICC');

-- AlterTable
ALTER TABLE "predictions" ADD COLUMN     "aic" DOUBLE PRECISION,
ADD COLUMN     "aicc" DOUBLE PRECISION,
ADD COLUMN     "candidatesTried" INTEGER,
ADD COLUMN     "coefficients" JSONB,
ADD COLUMN     "d" INTEGER,
ADD COLUMN     "logLik" DOUBLE PRECISION,
ADD COLUMN     "mae" DOUBLE PRECISION,
ADD COLUMN     "mape" DOUBLE PRECISION,
ADD COLUMN     "p" INTEGER,
ADD COLUMN     "q" INTEGER,
ADD COLUMN     "rmse" DOUBLE PRECISION,
ADD COLUMN     "selection" "ParamSelection" NOT NULL DEFAULT 'ACTIVE_MODEL',
ADD COLUMN     "sigma2" DOUBLE PRECISION,
ADD COLUMN     "testSize" INTEGER;

-- Backfill
UPDATE "predictions" SET "p" = m."p", "d" = m."d", "q" = m."q"
FROM "arima_models" m
WHERE m."id" = "predictions"."modelId";

-- AlterTable
ALTER TABLE "predictions" ALTER COLUMN "p" SET NOT NULL,
ALTER COLUMN "d" SET NOT NULL,
ALTER COLUMN "q" SET NOT NULL,
ALTER COLUMN "modelId" DROP NOT NULL;

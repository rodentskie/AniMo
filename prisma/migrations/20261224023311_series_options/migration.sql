-- Modelled series can be one irrigation status or the combined total.
-- Edited from the generated drop/re-add so existing rows keep their irrigation value;
-- ALTER COLUMN TYPE rebuilds the existing indexes on these columns.

-- CreateEnum
CREATE TYPE "SeriesIrrigation" AS ENUM ('IRRIGATED', 'NON_IRRIGATED', 'COMBINED');

-- AlterTable
ALTER TABLE "model_evaluations" ALTER COLUMN "irrigation" TYPE "SeriesIrrigation" USING "irrigation"::text::"SeriesIrrigation";

-- AlterTable
ALTER TABLE "predictions" ALTER COLUMN "irrigation" TYPE "SeriesIrrigation" USING "irrigation"::text::"SeriesIrrigation";
ALTER TABLE "predictions" ADD COLUMN "firstActualYear" INTEGER;

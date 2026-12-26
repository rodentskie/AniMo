-- CreateTable
CREATE TABLE "evaluation_points" (
    "id" TEXT NOT NULL,
    "evaluationId" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "actual" DECIMAL(14,2) NOT NULL,
    "predicted" DECIMAL(14,2) NOT NULL,

    CONSTRAINT "evaluation_points_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "evaluation_points_evaluationId_year_key" ON "evaluation_points"("evaluationId", "year");

-- AddForeignKey
ALTER TABLE "evaluation_points" ADD CONSTRAINT "evaluation_points_evaluationId_fkey" FOREIGN KEY ("evaluationId") REFERENCES "model_evaluations"("id") ON DELETE CASCADE ON UPDATE CASCADE;


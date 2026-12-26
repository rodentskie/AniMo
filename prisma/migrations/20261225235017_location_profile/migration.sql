/*
  Warnings:

  - A unique constraint covering the columns `[imageKey]` on the table `locations` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "locations" ADD COLUMN     "description" TEXT,
ADD COLUMN     "imageKey" TEXT,
ADD COLUMN     "latitude" DECIMAL(9,6),
ADD COLUMN     "longitude" DECIMAL(9,6),
ADD COLUMN     "region" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "locations_imageKey_key" ON "locations"("imageKey");

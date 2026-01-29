/*
  Warnings:

  - A unique constraint covering the columns `[numeroCnaps]` on the table `utilisateurs` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "utilisateurs" ADD COLUMN     "boolcnaps" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "numeroCnaps" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "utilisateurs_numeroCnaps_key" ON "utilisateurs"("numeroCnaps");

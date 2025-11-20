/*
  Warnings:

  - A unique constraint covering the columns `[numero]` on the table `Facture` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `numero` to the `Facture` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Facture" ADD COLUMN     "numero" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Facture_numero_key" ON "Facture"("numero");

/*
  Warnings:

  - You are about to drop the column `datePaiement` on the `cnaps` table. All the data in the column will be lost.
  - You are about to drop the column `mois` on the `cnaps` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `cnaps` table. All the data in the column will be lost.
  - You are about to drop the column `reference` on the `cnaps` table. All the data in the column will be lost.
  - You are about to drop the column `total` on the `cnaps` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[numeroCnaps]` on the table `cnaps` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[idUser]` on the table `cnaps` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[idUser,numeroCnaps]` on the table `cnaps` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `numeroCnaps` to the `cnaps` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "public"."cnaps_idUser_mois_key";

-- DropIndex
DROP INDEX "public"."cnaps_mois_idx";

-- DropIndex
DROP INDEX "public"."cnaps_reference_key";

-- AlterTable
ALTER TABLE "cnaps" DROP COLUMN "datePaiement",
DROP COLUMN "mois",
DROP COLUMN "notes",
DROP COLUMN "reference",
DROP COLUMN "total",
ADD COLUMN     "numeroCnaps" TEXT NOT NULL;

-- CreateTable
CREATE TABLE "paycnaps" (
    "id" SERIAL NOT NULL,
    "idCompte" INTEGER NOT NULL,
    "mois" TEXT NOT NULL,
    "montant" DOUBLE PRECISION NOT NULL,
    "datePaiement" TIMESTAMP(3) NOT NULL,
    "reference" TEXT NOT NULL,
    "notes" TEXT,

    CONSTRAINT "paycnaps_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "paycnaps_reference_key" ON "paycnaps"("reference");

-- CreateIndex
CREATE UNIQUE INDEX "cnaps_numeroCnaps_key" ON "cnaps"("numeroCnaps");

-- CreateIndex
CREATE UNIQUE INDEX "cnaps_idUser_key" ON "cnaps"("idUser");

-- CreateIndex
CREATE UNIQUE INDEX "cnaps_idUser_numeroCnaps_key" ON "cnaps"("idUser", "numeroCnaps");

-- AddForeignKey
ALTER TABLE "paycnaps" ADD CONSTRAINT "paycnaps_idCompte_fkey" FOREIGN KEY ("idCompte") REFERENCES "cnaps"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

/*
  Warnings:

  - Added the required column `idCompte` to the `entreprises` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "TransType" AS ENUM ('RETRAIT', 'DEPOT');

-- AlterTable
ALTER TABLE "entreprises" ADD COLUMN     "idCompte" INTEGER NOT NULL;

-- CreateTable
CREATE TABLE "transcompte" (
    "id" SERIAL NOT NULL,
    "reference" TEXT NOT NULL,
    "montant" INTEGER NOT NULL,
    "type" "TransType" NOT NULL,
    "idCompte" INTEGER NOT NULL,

    CONSTRAINT "transcompte_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compte" (
    "id" SERIAL NOT NULL,
    "montant" INTEGER NOT NULL,
    "updatedIn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "compte_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "transcompte_reference_key" ON "transcompte"("reference");

-- AddForeignKey
ALTER TABLE "transcompte" ADD CONSTRAINT "transcompte_idCompte_fkey" FOREIGN KEY ("idCompte") REFERENCES "compte"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

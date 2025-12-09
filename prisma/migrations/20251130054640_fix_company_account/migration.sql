/*
  Warnings:

  - A unique constraint covering the columns `[idEntreprise]` on the table `compte` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[idCompte]` on the table `entreprises` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `idEntreprise` to the `compte` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "compte" ADD COLUMN     "idEntreprise" INTEGER NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "compte_idEntreprise_key" ON "compte"("idEntreprise");

-- CreateIndex
CREATE UNIQUE INDEX "entreprises_idCompte_key" ON "entreprises"("idCompte");

-- AddForeignKey
ALTER TABLE "compte" ADD CONSTRAINT "compte_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

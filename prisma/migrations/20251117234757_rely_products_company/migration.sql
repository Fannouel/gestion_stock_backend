/*
  Warnings:

  - Added the required column `idEnntreprise` to the `produits` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "produits" ADD COLUMN     "idEnntreprise" INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE "produits" ADD CONSTRAINT "produits_idEnntreprise_fkey" FOREIGN KEY ("idEnntreprise") REFERENCES "Entreprise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

/*
  Warnings:

  - You are about to drop the column `idEnntreprise` on the `produits` table. All the data in the column will be lost.
  - Added the required column `idEntreprise` to the `produits` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."produits" DROP CONSTRAINT "produits_idEnntreprise_fkey";

-- AlterTable
ALTER TABLE "produits" DROP COLUMN "idEnntreprise",
ADD COLUMN     "idEntreprise" INTEGER NOT NULL;

-- AddForeignKey
ALTER TABLE "produits" ADD CONSTRAINT "produits_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "Entreprise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

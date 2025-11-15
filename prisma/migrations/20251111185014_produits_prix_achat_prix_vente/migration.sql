/*
  Warnings:

  - You are about to drop the column `prix` on the `produits` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "produits" DROP COLUMN "prix",
ADD COLUMN     "prixAchat" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "prixVente" INTEGER NOT NULL DEFAULT 0;

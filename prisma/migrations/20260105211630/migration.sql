/*
  Warnings:

  - Added the required column `formule` to the `offre` table without a default value. This is not possible if the table is not empty.
  - Added the required column `nombreUtilisateurs` to the `offre` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "formuleOffre" AS ENUM ('ESSAI', 'ESSENTIEL', 'STANDART', 'PREMIUM');

-- AlterTable
ALTER TABLE "offre" ADD COLUMN     "formule" "formuleOffre" NOT NULL,
ADD COLUMN     "nombreUtilisateurs" INTEGER NOT NULL;

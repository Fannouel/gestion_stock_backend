/*
  Warnings:

  - Added the required column `activite` to the `Entreprise` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Entreprise" ADD COLUMN     "activite" TEXT NOT NULL;

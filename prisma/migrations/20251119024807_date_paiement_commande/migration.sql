/*
  Warnings:

  - Added the required column `datePaiement` to the `commandes` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "commandes" ADD COLUMN     "datePaiement" TIMESTAMP(3) NOT NULL;

/*
  Warnings:

  - Added the required column `endDate` to the `abonnement` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "abonnement" ADD COLUMN     "endDate" TIMESTAMP(3) NOT NULL;

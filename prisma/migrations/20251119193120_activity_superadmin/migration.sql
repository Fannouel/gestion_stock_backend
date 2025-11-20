/*
  Warnings:

  - Added the required column `superAdmin` to the `activites` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "activites" ADD COLUMN     "superAdmin" BOOLEAN NOT NULL;

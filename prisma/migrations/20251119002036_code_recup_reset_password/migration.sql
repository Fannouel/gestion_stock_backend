/*
  Warnings:

  - You are about to drop the column `token` on the `passwordreset` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[code]` on the table `passwordreset` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `code` to the `passwordreset` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "public"."passwordreset_token_idx";

-- DropIndex
DROP INDEX "public"."passwordreset_token_key";

-- AlterTable
ALTER TABLE "passwordreset" DROP COLUMN "token",
ADD COLUMN     "code" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "passwordreset_code_key" ON "passwordreset"("code");

-- CreateIndex
CREATE INDEX "passwordreset_code_idx" ON "passwordreset"("code");

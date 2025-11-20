/*
  Warnings:

  - You are about to drop the `CompanyMailer` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."CompanyMailer" DROP CONSTRAINT "CompanyMailer_email_fkey";

-- DropTable
DROP TABLE "public"."CompanyMailer";

-- CreateTable
CREATE TABLE "companymailer" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,

    CONSTRAINT "companymailer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "companymailer_email_key" ON "companymailer"("email");

-- CreateIndex
CREATE INDEX "companymailer_email_idx" ON "companymailer"("email");

-- AddForeignKey
ALTER TABLE "companymailer" ADD CONSTRAINT "companymailer_email_fkey" FOREIGN KEY ("email") REFERENCES "entreprises"("email") ON DELETE RESTRICT ON UPDATE CASCADE;

/*
  Warnings:

  - You are about to drop the `Entreprise` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."clients" DROP CONSTRAINT "clients_idEntreprise_fkey";

-- DropForeignKey
ALTER TABLE "public"."produits" DROP CONSTRAINT "produits_idEntreprise_fkey";

-- DropForeignKey
ALTER TABLE "public"."professions" DROP CONSTRAINT "professions_idEntreprise_fkey";

-- DropTable
DROP TABLE "public"."Entreprise";

-- CreateTable
CREATE TABLE "entreprises" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "ref" TEXT NOT NULL,
    "activite" TEXT NOT NULL,

    CONSTRAINT "entreprises_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "entreprises_email_key" ON "entreprises"("email");

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "produits" ADD CONSTRAINT "produits_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professions" ADD CONSTRAINT "professions_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

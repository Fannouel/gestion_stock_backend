/*
  Warnings:

  - You are about to drop the `Facture` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."Facture" DROP CONSTRAINT "Facture_idCommande_fkey";

-- DropTable
DROP TABLE "public"."Facture";

-- CreateTable
CREATE TABLE "conge" (
    "id" SERIAL NOT NULL,
    "idUser" INTEGER NOT NULL,
    "dateDebut" TIMESTAMP(3) NOT NULL,
    "dateFin" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "conge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "facture" (
    "id" SERIAL NOT NULL,
    "numero" TEXT NOT NULL,
    "idCommande" INTEGER NOT NULL,
    "datePaiement" TIMESTAMP(3) NOT NULL,
    "payed" BOOLEAN NOT NULL,
    "retard" BOOLEAN NOT NULL,

    CONSTRAINT "facture_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "facture_numero_key" ON "facture"("numero");

-- AddForeignKey
ALTER TABLE "conge" ADD CONSTRAINT "conge_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "facture" ADD CONSTRAINT "facture_idCommande_fkey" FOREIGN KEY ("idCommande") REFERENCES "commandes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

/*
  Warnings:

  - You are about to drop the `Activities` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Archives` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Client` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Commande` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Pointage` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `Profession` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."Activities" DROP CONSTRAINT "Activities_idUser_fkey";

-- DropForeignKey
ALTER TABLE "public"."Client" DROP CONSTRAINT "Client_idEntreprise_fkey";

-- DropForeignKey
ALTER TABLE "public"."Commande" DROP CONSTRAINT "Commande_idClient_fkey";

-- DropForeignKey
ALTER TABLE "public"."Commande" DROP CONSTRAINT "Commande_idProduit_fkey";

-- DropForeignKey
ALTER TABLE "public"."Pointage" DROP CONSTRAINT "Pointage_idUser_fkey";

-- DropForeignKey
ALTER TABLE "public"."utilisateurs" DROP CONSTRAINT "utilisateurs_idProfession_fkey";

-- DropTable
DROP TABLE "public"."Activities";

-- DropTable
DROP TABLE "public"."Archives";

-- DropTable
DROP TABLE "public"."Client";

-- DropTable
DROP TABLE "public"."Commande";

-- DropTable
DROP TABLE "public"."Pointage";

-- DropTable
DROP TABLE "public"."Profession";

-- CreateTable
CREATE TABLE "clients" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "idEntreprise" INTEGER NOT NULL,

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commandes" (
    "id" SERIAL NOT NULL,
    "idProduit" INTEGER NOT NULL,
    "idClient" INTEGER NOT NULL,
    "quantite" INTEGER NOT NULL,
    "valide" BOOLEAN NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commandes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pointages" (
    "id" SERIAL NOT NULL,
    "in" TIMESTAMP(3) NOT NULL,
    "out" TIMESTAMP(3) NOT NULL,
    "idUser" INTEGER NOT NULL,

    CONSTRAINT "pointages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "professions" (
    "id" SERIAL NOT NULL,
    "poste" TEXT NOT NULL,
    "salaire" INTEGER NOT NULL,
    "idEntreprise" INTEGER NOT NULL,

    CONSTRAINT "professions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activites" (
    "id" SERIAL NOT NULL,
    "idUser" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "activites_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "archives" (
    "id" SERIAL NOT NULL,
    "idActivity" INTEGER NOT NULL,
    "dataType" "DataType" NOT NULL,
    "data" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "expiration" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "archives_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "clients_email_key" ON "clients"("email");

-- AddForeignKey
ALTER TABLE "utilisateurs" ADD CONSTRAINT "utilisateurs_idProfession_fkey" FOREIGN KEY ("idProfession") REFERENCES "professions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "Entreprise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_idProduit_fkey" FOREIGN KEY ("idProduit") REFERENCES "produits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commandes" ADD CONSTRAINT "commandes_idClient_fkey" FOREIGN KEY ("idClient") REFERENCES "clients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pointages" ADD CONSTRAINT "pointages_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "professions" ADD CONSTRAINT "professions_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "Entreprise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activites" ADD CONSTRAINT "activites_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

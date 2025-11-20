/*
  Warnings:

  - Added the required column `idClient` to the `Commande` table without a default value. This is not possible if the table is not empty.
  - Added the required column `idEntreprise` to the `utilisateurs` table without a default value. This is not possible if the table is not empty.
  - Added the required column `role` to the `utilisateurs` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'USER');

-- CreateEnum
CREATE TYPE "DataType" AS ENUM ('USER', 'PROFESSION', 'PRODUCT', 'TRANSACTION');

-- AlterTable
ALTER TABLE "Commande" ADD COLUMN     "idClient" INTEGER NOT NULL;

-- AlterTable
ALTER TABLE "utilisateurs" ADD COLUMN     "idEntreprise" INTEGER NOT NULL,
ADD COLUMN     "role" "Role" NOT NULL;

-- CreateTable
CREATE TABLE "Entreprise" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "ref" TEXT NOT NULL,

    CONSTRAINT "Entreprise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Client" (
    "id" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "idEntreprise" INTEGER NOT NULL,

    CONSTRAINT "Client_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Activities" (
    "id" SERIAL NOT NULL,
    "idUser" INTEGER NOT NULL,
    "action" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "expiration" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Archives" (
    "id" SERIAL NOT NULL,
    "idActivity" INTEGER NOT NULL,
    "dataType" "DataType" NOT NULL,
    "data" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "expiration" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Archives_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Entreprise_email_key" ON "Entreprise"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Client_email_key" ON "Client"("email");

-- AddForeignKey
ALTER TABLE "utilisateurs" ADD CONSTRAINT "utilisateurs_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "Entreprise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Client" ADD CONSTRAINT "Client_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "Entreprise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Commande" ADD CONSTRAINT "Commande_idClient_fkey" FOREIGN KEY ("idClient") REFERENCES "Client"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Activities" ADD CONSTRAINT "Activities_idUser_fkey" FOREIGN KEY ("idUser") REFERENCES "utilisateurs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

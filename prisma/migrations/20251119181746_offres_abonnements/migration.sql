-- CreateEnum
CREATE TYPE "DureeAbonnement" AS ENUM ('MENSUELLE', 'ANNUELLE');

-- CreateTable
CREATE TABLE "offre" (
    "id" SERIAL NOT NULL,
    "duree" "DureeAbonnement" NOT NULL,
    "montant" INTEGER NOT NULL,
    "services" TEXT NOT NULL,

    CONSTRAINT "offre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "abonnement" (
    "id" SERIAL NOT NULL,
    "reference" TEXT NOT NULL,
    "idOffre" INTEGER NOT NULL,
    "idEntreprise" INTEGER NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "abonnement_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "abonnement_reference_key" ON "abonnement"("reference");

-- AddForeignKey
ALTER TABLE "abonnement" ADD CONSTRAINT "abonnement_idOffre_fkey" FOREIGN KEY ("idOffre") REFERENCES "offre"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "abonnement" ADD CONSTRAINT "abonnement_idEntreprise_fkey" FOREIGN KEY ("idEntreprise") REFERENCES "entreprises"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

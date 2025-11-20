-- CreateTable
CREATE TABLE "Facture" (
    "id" SERIAL NOT NULL,
    "idCommande" INTEGER NOT NULL,
    "datePaiement" TIMESTAMP(3) NOT NULL,
    "payed" BOOLEAN NOT NULL,
    "retard" BOOLEAN NOT NULL,

    CONSTRAINT "Facture_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Facture" ADD CONSTRAINT "Facture_idCommande_fkey" FOREIGN KEY ("idCommande") REFERENCES "commandes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

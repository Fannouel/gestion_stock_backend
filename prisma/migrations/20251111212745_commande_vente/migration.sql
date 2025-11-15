-- CreateTable
CREATE TABLE "Commande" (
    "id" SERIAL NOT NULL,
    "idProduit" INTEGER NOT NULL,
    "quantite" INTEGER NOT NULL,
    "valide" BOOLEAN NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Commande_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Commande" ADD CONSTRAINT "Commande_idProduit_fkey" FOREIGN KEY ("idProduit") REFERENCES "produits"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
